/* eslint-disable */
// Crumple Carousel — Originkit
// Sava adaptation: transparent garment cutouts, slow autonomous row, no paper popup.
// Original supplied by Bright; Originkit authorship retained. No license supplied with source.

"use client";

/**
 * CrumpleCarousel — a diagonal row of printed cloth posters lying on a dark
 * floor. Scroll
 * or drag and the row slides along its diagonal; the faster it goes the more
 * the sheets crumple, twist and lift, then smooth themselves flat again as it
 * lands on a poster. The pointer dents the cloth it passes over. Click a
 * poster and it flies up flat to face you while a paper information sheet
 * unfolds beside it (number, title, description, year / format / ink), and the
 * rest of the row fades to a grey ghost; click again to send it home.
 *
 * The default look:
 *   - the resting row: one camera with a 32.1° lens; cards 3:4 leaning 69.3°
 *     on their height axis (each one's raised edge lies over the next), 0.851
 *     card heights apart, so the card one slot down-left looms and stretches.
 *   - the open pair: each sheet 84.4% of the frame high, 2.3% apart, the pair
 *     centred; the info sheet's type set at fixed shares of the sheet.
 *   - a black floor; the ghosted row fades to 30% grey over it.
 *   - timing: a card reaches its open place in ~0.2 s while crumpled, both
 *     sheets are smooth by ~0.7 s; closing takes ~0.25 s.
 *
 * Engine: every sheet is a position-based cloth (stretch, shear and bend
 * constraints) on a fixed 120 Hz substep, held to its pose by springs whose
 * targets gather in and fold out of plane while it crumples, so the folds are
 * real buckling. Sheets that are flat and still cost nothing (a shared rest
 * mesh); the loop draws only while something moves, pauses off screen, caps
 * the pixel ratio and steps resolution down on measured GPU time.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 672
 */

import { animate } from "framer-motion";
import type { Transition } from "framer-motion";
import {
  useEffect,
  useRef,
  type CSSProperties,
  type MutableRefObject,
} from "react";

// ---------------------------------------------------------------------------
// Types and defaults
// ---------------------------------------------------------------------------

type ImageValue = string | { src?: string; srcSet?: string; alt?: string };

export interface PosterItem {
  image?: ImageValue;
  offsetY?: number;
  title?: string;
  description?: string;
  tag?: string;
  year?: string;
  format?: string;
  ink?: string;
}

interface FontValue {
  fontFamily?: string;
  fontWeight?: number | string;
  fontStyle?: string;
  fontSize?: number | string;
  letterSpacing?: number | string;
  lineHeight?: number | string;
  variant?: string;
  textAlign?: string;
}

interface Placement {
  x: number;
  y: number;
  angle: number;
  tilt: number;
}

interface Look {
  shadow: number;
  grain: number;
  sheen: number;
  paper: string;
}

interface Interaction {
  /** How hard the sheets crumple as they move and as a poster flies open, 0–10. */
  crumple: number;
  wheel: boolean;
  drag: boolean;
  sensitivity: number;
  hover: number;
  open: boolean;
}

interface Advanced {
  /** Frame-rate ceiling; touch devices are additionally capped at 30. */
  maxFps: number;
  fov: number;
  lean: number;
  ghost: number;
  flutter: number;
  settle: number;
  wrinkle: number;
  pixelRatio: number;
}

export interface CrumpleCarouselProps {
  /** The posters. Each row's Title, Description and table go on its info sheet. */
  items?: PosterItem[];
  background?: string;
  /** The info sheet's title. Size in px at the 1200×672 reference frame; Line Height spaces a title that wraps. */
  font?: FontValue;
  /** The info sheet's description. Size in px at the reference frame; Line Height spaces its lines. */
  bodyFont?: FontValue;
  /** The info sheet's small type: NO., the tag and the year / format / ink table. Line Height spaces the table rows. */
  labelFont?: FontValue;
  textColor?: string;
  /** Space between posters along the row, 0–10. */
  spacing?: number;
  /** Poster width, px at the reference frame (its size when opened). */
  cardWidth?: number;
  /** Poster height, px at the reference frame (its size when opened). */
  cardHeight?: number;
  /** Corner radius, px at the reference frame. */
  radius?: number;
  look?: Partial<Look>;
  placement?: Partial<Placement>;
  interaction?: Partial<Interaction>;
  /** Superseded by Interaction › Crumple; still read when that is not set. */
  crumple?: number;
  /** Drives the open / close flight of a poster and its info sheet. */
  transition?: Transition;
  advanced?: Partial<Advanced>;
  style?: CSSProperties;
  /** Continuous movement in slots per second; 0 disables autonomous movement. */
  autoScroll?: number;
  /** Small permanent movement crease, 0–0.2. Reduced motion disables it. */
  crease?: number;
  ariaLabel?: string;
  className?: string;
  onReady?: () => void;
  onError?: (error: Error) => void;
}

const REF_W = 1200;
const REF_H = 672;
const REF_ASPECT = REF_W / REF_H;

/** The fitted camera (world: floor z = 0, card height 1). */
const CAM_DIST = 2.7335;
const CAM_AZ = 14.3882;
const CAM_EL = 58.6544;
const CAM_ROLL = 57.4767;
const TARGET_X = 0.0667;
const TARGET_Y = -0.188;
/** The row's direction on the floor and the cards' own turn off it (degrees). */
const ROW_DIR = 104.1377;
const CARD_TURN = -0.6079;
/** Card heights between neighbours. */
const ROW_SPACING = 0.8511;
/** Open pair: sheet height, gap and pair centre as shares of the contained frame height S. */
const OPEN_H = 0.844;
const OPEN_GAP = 0.023;
const OPEN_CX = -0.017;
const OPEN_CY = -0.006;
/** Card px at the reference frame per world unit (the open sheet's height). */
const PX_PER_UNIT = OPEN_H * REF_H;
const DEFAULT_CARD_HEIGHT = Math.round(PX_PER_UNIT); // 567
const DEFAULT_CARD_WIDTH = Math.round(PX_PER_UNIT * 0.75); // 425

const DEFAULT_FONT: FontValue = {
  fontFamily: "Inter",
  fontWeight: 500,
  fontStyle: "normal",
  fontSize: 87,
  letterSpacing: "-0.045em",
  lineHeight: "1em",
};
/** Description: 12.2 px on the 567 px sheet, 1.48 leading. */
const DEFAULT_BODY_FONT: FontValue = {
  fontFamily: "Inter",
  fontWeight: 400,
  fontStyle: "normal",
  fontSize: 12.2,
  letterSpacing: "0em",
  lineHeight: "1.48em",
};
/** Labels: monospace 9.9 px, the table rows 3 lines apart. */
const DEFAULT_LABEL_FONT: FontValue = {
  fontFamily: "IBM Plex Mono",
  fontWeight: 400,
  fontStyle: "normal",
  fontSize: 9.9,
  letterSpacing: "0.04em",
  lineHeight: "3em",
};
const DEFAULT_LOOK: Look = {
  shadow: 0,
  grain: 0.5,
  sheen: 1.5,
  paper: "#F2F0EC",
};
const DEFAULT_PLACEMENT: Placement = { x: 0, y: 0, angle: 0, tilt: 0 };
const DEFAULT_INTERACTION: Interaction = {
  crumple: 6,
  wheel: false,
  drag: true,
  sensitivity: 5,
  hover: 3,
  open: false,
};
const DEFAULT_ADVANCED: Advanced = {
  fov: 32.1,
  lean: 69.3,
  ghost: 30,
  flutter: 5,
  settle: 0.8,
  wrinkle: 3,
  pixelRatio: 1.5,
  maxFps: 60,
};
const DEFAULT_TRANSITION: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 32,
  mass: 1,
};

const DEFAULT_ITEMS: PosterItem[] = [{ title: "Garment" }];

// ---------------------------------------------------------------------------
// Cloth and engine constants
// ---------------------------------------------------------------------------

/** Sim grid: ~0.05 card heights a cell at 3:4. */
const NX = 16;
const NY = 21;
const NP = NX * NY;
/** Drawn mesh: the sim grid refined 3× by a cubic B-spline, plus a skirt for the SDF edge. */
const TOUCH_DEVICE =
  typeof window !== "undefined" &&
  window.matchMedia("(pointer:coarse)").matches;
const REFINE = TOUCH_DEVICE ? 2 : 3;
const FX = (NX - 1) * REFINE + 1;
const FY = (NY - 1) * REFINE + 1;
const RX = FX + 2;
const RY = FY + 2;
const RP = RX * RY;
const SKIRT = 0.025;
const VSTRIDE = 7; // pos 3, normal 3, cavity 1
const H_STEP = 1 / 120;
const MAX_STEPS = 5;
const ITERATIONS = 3;
const K_STRETCH = 1;
const K_SHEAR = 0.5;
const K_BEND = 0.22;
/** Crumple field: how far a fully crumpled sheet gathers in, how high it folds. */
const GATHER = 0.6;
const FOLD_Z = 0.17;
const TWIST = 0.7;
/** Row speed (slots/s) at which the crumple is fully up, and where it starts. */
const CRUMPLE_SPEED = 2.2;
const CRUMPLE_FROM = 0.1;
/** Open flight: crumple per unit of open progress per second. */
const OPEN_CRUMPLE = 0.32;
/** A crumpled sheet lifts off the floor this far (card heights). */
const LIFT = 0.14;
/** Pointer dent: radius (card heights), drag / pinch / press strength. */
const HOVER_R = 0.13;
const HOVER_DRAG = 18;
const HOVER_PINCH = 40;
const HOVER_PRESS = 7;
/** Soft wrinkle every sheet keeps at rest, at Wrinkle 3 (card heights). */
const WRINKLE = 0.0075;
/** Air drag along the normal (per second). */
const AIR_DRAG = 5;
/** Rest test (card heights). */
const SLEEP_DISP = 6e-4;
const SLEEP_STEP = 2.5e-5;
/** Light in camera space: upper left, in front. */
const LIGHT = normalize3([-0.42, 0.6, 0.68]);
/** Wheel px per slot at Scroll Sens. 5, and snap delay after the last wheel event (s). */
const WHEEL_PX = 240;
const WHEEL_SNAP = 0.14;
/** Row spring: free and while held. */
const ROW_OMEGA = 10.5;
const DRAG_OMEGA = 30;
/** Visible slot window around the row position. */
const SLOTS_BACK = 4;
const SLOTS_AHEAD = 6;
/** Texture long side buckets and pacing. */
const TEX_BUCKETS = [512, 768, 1024];
const FRAME_MS = 1000 / 60;
const RES_LEVELS = [1, 0.85, 0.72, 0.6];
const MAX_PIXELS = 2.4e6;
/** Faces the built-in prints and the info sheet need. */
const POSTER_FACE = "Inter";
const SANS_STACK = `"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif`;
const INFO_ID = -1e6;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function normalize3(v: number[]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function clamp(v: number, a: number, b: number) {
  return v < a ? a : v > b ? b : v;
}
function num(v: unknown, d: number): number {
  const n =
    typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : d;
}
function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
const mod = (k: number, n: number) => ((k % n) + n) % n;
function imageOf(item: PosterItem | ImageValue | undefined): string {
  if (!item) return "";
  if (typeof item === "string") return item;
  if ("image" in item || "title" in item || "offsetY" in item) {
    const im = (item as PosterItem).image;
    if (!im) return "";
    return typeof im === "string" ? im : im.src || "";
  }
  return (item as { src?: string }).src || "";
}
function offsetOf(item: PosterItem | undefined): number {
  return item && typeof item === "object" ? num(item.offsetY, 0) : 0;
}
// Fonts --------------------------------------------------------------------

interface FontInfo {
  family: string;
  weight: number;
  style: "normal" | "italic";
  size: number;
  /** Letter spacing: em part and px part (px at the reference frame). */
  lsEm: number;
  lsPx: number;
  /** Line height as a multiple of the size. */
  lh: number;
}
function firstFamily(f: string | undefined) {
  const s = String(f || "").trim();
  if (!s) return "";
  return s
    .split(",")[0]
    .trim()
    .replace(/^["']|["']$/g, "");
}
/** One reader for every shape Framer sends: numbers, "20px", "-0.02em", "120%", "1.2". */
function readFont(
  font: FontValue | undefined,
  defaults: FontValue = DEFAULT_FONT,
): FontInfo {
  const f = { ...defaults, ...font };
  const size = Math.max(2, num(f.fontSize, num(defaults.fontSize, 16)));
  const fam =
    firstFamily(f.fontFamily) || firstFamily(defaults.fontFamily) || "Inter";
  let weight = num(f.fontWeight, NaN);
  if (!Number.isFinite(weight) && typeof f.variant === "string") {
    const v = f.variant.toLowerCase();
    weight = /thin/.test(v)
      ? 100
      : /extra ?light/.test(v)
        ? 200
        : /light/.test(v)
          ? 300
          : /medium/.test(v)
            ? 500
            : /semi ?bold/.test(v)
              ? 600
              : /extra ?bold/.test(v)
                ? 800
                : /black/.test(v)
                  ? 900
                  : /bold/.test(v)
                    ? 700
                    : 400;
  }
  if (!Number.isFinite(weight)) weight = num(defaults.fontWeight, 400);
  const style =
    f.fontStyle === "italic" ||
    (typeof f.variant === "string" && /italic/i.test(f.variant))
      ? "italic"
      : "normal";
  let lsEm = 0,
    lsPx = 0;
  const ls = f.letterSpacing;
  if (typeof ls === "number") lsPx = ls;
  else if (typeof ls === "string") {
    const v = parseFloat(ls);
    if (Number.isFinite(v)) {
      if (/em$/.test(ls.trim())) lsEm = v;
      else if (/%$/.test(ls.trim())) lsEm = v / 100;
      else lsPx = v;
    }
  }
  let lh = 1;
  const L = f.lineHeight;
  if (typeof L === "number") lh = L > 4 ? L / size : L;
  else if (typeof L === "string") {
    const v = parseFloat(L);
    const t = L.trim();
    if (Number.isFinite(v))
      lh = /px$/.test(t) ? v / size : /%$/.test(t) ? v / 100 : v;
  }
  return {
    family: fam,
    weight: clamp(Math.round(weight), 100, 900),
    style,
    size,
    lsEm,
    lsPx,
    lh: clamp(lh, 0.5, 8),
  };
}
function familyCss(fam: string) {
  if (/^(serif|sans-serif|monospace|system-ui|cursive)$/i.test(fam)) return fam;
  return `"${fam}", ${SANS_STACK}`;
}
const fontLinks = new Map<string, Promise<void>>();
/** Google Fonts stylesheet for a family with these weights / italics; resolves on load or failure. */
function ensureGoogleFont(
  fam: string,
  weights: number[],
  italic: boolean,
): Promise<void> {
  if (
    typeof document === "undefined" ||
    !fam ||
    /^(serif|sans-serif|monospace|system-ui|cursive)$/i.test(fam)
  )
    return Promise.resolve();
  const ws = Array.from(
    new Set(weights.map((w) => clamp(Math.round(w / 100) * 100, 100, 900))),
  ).sort((a, b) => a - b);
  const key = fam + "|" + ws.join(",") + "|" + (italic ? 1 : 0);
  const have = fontLinks.get(key);
  if (have) return have;
  const pairs: string[] = [];
  for (const w of ws) pairs.push("0," + w);
  if (italic) for (const w of ws) pairs.push("1," + w);
  const p = new Promise<void>((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fam).replace(/%20/g, "+")}:ital,wght@${pairs.join(";")}&display=swap`;
    link.onload = () => resolve();
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });
  fontLinks.set(key, p);
  return p;
}

// 4×4 column-major matrices ------------------------------------------------

type M4 = Float32Array;
function m4(): M4 {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}
function mul(out: M4, a: M4, b: M4) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4],
      b1 = b[c * 4 + 1],
      b2 = b[c * 4 + 2],
      b3 = b[c * 4 + 3];
    out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}
/** Quaternion of a rotation matrix's 3×3 (columns X, Y, Z of m). */
function quatOf(m: M4, q: Float64Array) {
  const m00 = m[0],
    m01 = m[4],
    m02 = m[8],
    m10 = m[1],
    m11 = m[5],
    m12 = m[9],
    m20 = m[2],
    m21 = m[6],
    m22 = m[10];
  const tr = m00 + m11 + m22;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q[3] = 0.25 * s;
    q[0] = (m21 - m12) / s;
    q[1] = (m02 - m20) / s;
    q[2] = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    q[3] = (m21 - m12) / s;
    q[0] = 0.25 * s;
    q[1] = (m01 + m10) / s;
    q[2] = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    q[3] = (m02 - m20) / s;
    q[0] = (m01 + m10) / s;
    q[1] = 0.25 * s;
    q[2] = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    q[3] = (m10 - m01) / s;
    q[0] = (m02 + m20) / s;
    q[1] = (m12 + m21) / s;
    q[2] = 0.25 * s;
  }
}
function slerp(a: Float64Array, b: Float64Array, t: number, out: Float64Array) {
  let bx = b[0],
    by = b[1],
    bz = b[2],
    bw = b[3];
  let d = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
  if (d < 0) {
    d = -d;
    bx = -bx;
    by = -by;
    bz = -bz;
    bw = -bw;
  }
  let k0: number, k1: number;
  if (d > 0.9995) {
    k0 = 1 - t;
    k1 = t;
  } else {
    const th = Math.acos(clamp(d, -1, 1)),
      s = Math.sin(th);
    k0 = Math.sin((1 - t) * th) / s;
    k1 = Math.sin(t * th) / s;
  }
  out[0] = a[0] * k0 + bx * k1;
  out[1] = a[1] * k0 + by * k1;
  out[2] = a[2] * k0 + bz * k1;
  out[3] = a[3] * k0 + bw * k1;
  const l = Math.hypot(out[0], out[1], out[2], out[3]) || 1;
  out[0] /= l;
  out[1] /= l;
  out[2] /= l;
  out[3] /= l;
}
/** Columns X, Y, Z of m from a unit quaternion (translation untouched). */
function setRot(m: M4, q: Float64Array) {
  const x = q[0],
    y = q[1],
    z = q[2],
    w = q[3];
  m[0] = 1 - 2 * (y * y + z * z);
  m[1] = 2 * (x * y + z * w);
  m[2] = 2 * (x * z - y * w);
  m[3] = 0;
  m[4] = 2 * (x * y - z * w);
  m[5] = 1 - 2 * (x * x + z * z);
  m[6] = 2 * (y * z + x * w);
  m[7] = 0;
  m[8] = 2 * (x * z + y * w);
  m[9] = 2 * (y * z - x * w);
  m[10] = 1 - 2 * (x * x + y * y);
  m[11] = 0;
  m[15] = 1;
}

// ---------------------------------------------------------------------------
// Built-in prints
// ---------------------------------------------------------------------------

type Painter = (g: CanvasRenderingContext2D, W: number, H: number) => void;

const paintSun: Painter = (g, W, H) => {
  g.fillStyle = "#F93416";
  g.fillRect(0, 0, W, H);
  g.beginPath();
  g.arc(0.494 * W, 0.445 * H, 0.31 * W, 0, Math.PI * 2);
  g.arc(0.494 * W, 0.445 * H, 0.14 * W, 0, Math.PI * 2, true);
  g.fillStyle = "#F8F8F6";
  g.fill();
};
const paintFold: Painter = (g, W, H) => {
  g.fillStyle = "#0E0E0E";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#FAFAFA";
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  let fs = 0.2 * H;
  const gl = g as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in gl) gl.letterSpacing = "0px";
  g.font = `700 ${fs}px ${familyCss(POSTER_FACE)}`;
  const w = g.measureText("FOLD").width || 1;
  // five lines of the word, 0.64 of the sheet wide, an even pitch down it
  fs *= (0.64 * W) / w;
  g.font = `700 ${fs}px ${familyCss(POSTER_FACE)}`;
  if ("letterSpacing" in gl) gl.letterSpacing = `${(-0.02 * fs).toFixed(2)}px`;
  for (let i = 0; i < 5; i++)
    g.fillText("FOLD", 0.09 * W, (0.215 + i * 0.168) * H);
  if ("letterSpacing" in gl) gl.letterSpacing = "0px";
};
const paintGrid: Painter = (g, W, H) => {
  g.fillStyle = "#AE95E8";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#23105C";
  const cols = [0.161, 0.329, 0.496, 0.662, 0.83];
  const rows = [0.12, 0.241, 0.361, 0.481, 0.602, 0.722, 0.837];
  const rad = [0.026, 0.045, 0.062];
  for (let r = 0; r < rows.length; r++)
    for (let c = 0; c < cols.length; c++) {
      g.beginPath();
      g.arc(cols[c] * W, rows[r] * H, rad[(r + c) % 3] * W, 0, Math.PI * 2);
      g.fill();
    }
};
const paintArc: Painter = (g, W, H) => {
  g.fillStyle = "#99E651";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#101010";
  const cx = 0.519 * W,
    cy = 0.525 * H,
    ro = 0.494 * W,
    ri = 0.333 * W;
  const a0 = (141 * Math.PI) / 180,
    a1 = (325 * Math.PI) / 180;
  g.beginPath();
  g.arc(cx, cy, ro, a0, a1);
  g.arc(cx, cy, ri, a1, a0, true);
  g.closePath();
  g.fill();
  g.beginPath();
  g.arc(0.716 * W, 0.683 * H, 0.111 * W, 0, Math.PI * 2);
  g.fill();
};
const paintRings: Painter = (g, W, H) => {
  g.fillStyle = "#F2EEE8";
  g.fillRect(0, 0, W, H);
  const cx = 0.5 * W,
    cy = 0.44 * H,
    w = 0.0285 * W;
  g.strokeStyle = "#111111";
  g.lineWidth = w;
  for (let k = 0; k < 7; k++) {
    g.beginPath();
    g.arc(cx, cy, w * (1.5 + 2 * k), 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = "#111111";
  g.beginPath();
  g.arc(cx, cy, w * 0.55, 0, Math.PI * 2);
  g.fill();
};
const paintStripe: Painter = (g, W, H) => {
  g.fillStyle = "#F9B704";
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H / 2);
  g.rotate(Math.PI / 4);
  g.fillStyle = "#0F0B0F";
  const P = 0.18 * W,
    bw = 0.075 * W,
    R = Math.hypot(W, H);
  for (let x = -R; x < R; x += P) g.fillRect(x, -R, bw, 2 * R);
  g.restore();
};
const paintMoon: Painter = (g, W, H) => {
  g.fillStyle = "#11403A";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#FFB0D3";
  const cols = [0.3, 0.7],
    rows = [0.17, 0.39, 0.61, 0.83];
  const r = 0.16 * W;
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < cols.length; j++) {
      const rot = ((i + 2 * j) % 4) * (Math.PI / 2);
      g.beginPath();
      g.arc(cols[j] * W, rows[i] * H, r, rot, rot + Math.PI);
      g.closePath();
      g.fill();
    }
};
const paintCheck: Painter = (g, W, H) => {
  g.fillStyle = "#F3EFE8";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#D91B2B";
  const nx = 4,
    cell = W / nx,
    ny = Math.ceil(H / cell);
  for (let r = 0; r < ny; r++)
    for (let c = 0; c < nx; c++)
      if ((r + c) % 2 === 0)
        g.fillRect(c * cell, r * cell, cell + 0.5, cell + 0.5);
};
const paintPlus: Painter = (g, W, H) => {
  g.fillStyle = "#1B30F5";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#FFFFFF";
  const arm = 0.075 * W,
    t = 0.028 * W;
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = (0.16 + j * 0.227) * W,
        y = (0.1 + i * 0.16) * H;
      g.fillRect(x - arm, y - t / 2, 2 * arm, t);
      g.fillRect(x - t / 2, y - arm, t, 2 * arm);
    }
};
const paintWave: Painter = (g, W, H) => {
  g.fillStyle = "#14143A";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#3ED8C9";
  g.lineWidth = 0.048 * W;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let k = 0; k < 7; k++) {
    const y0 = (0.115 + k * 0.128) * H;
    g.beginPath();
    for (let i = 0; i <= 80; i++) {
      const x = (-0.05 + (i / 80) * 1.1) * W;
      const y = y0 + 0.034 * H * Math.sin((x / (0.42 * W)) * Math.PI * 2);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
};
const BUILT_IN: Painter[] = [
  paintSun,
  paintFold,
  paintGrid,
  paintArc,
  paintRings,
  paintStripe,
  paintMoon,
  paintPlus,
  paintCheck,
  paintWave,
];
const BUILT_IN_NAMES = [
  "sun",
  "fold",
  "grid",
  "arc",
  "rings",
  "stripe",
  "moon",
  "plus",
  "check",
  "wave",
];
function builtInFor(item: PosterItem | undefined, i: number) {
  const t = (item?.title || "").trim().toLowerCase();
  const k = BUILT_IN_NAMES.indexOf(t);
  return k >= 0 ? k : mod(i, BUILT_IN.length);
}

/** Text with letter spacing (native where the canvas has it, glyph by glyph otherwise). */
function spacedText(
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  ls: number,
  align: "left" | "right",
) {
  const gl = g as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in gl) {
    gl.letterSpacing = `${ls.toFixed(2)}px`;
    g.textAlign = align;
    // spacing is added after the last glyph too: a right-aligned line would sit short by it
    g.fillText(s, align === "right" ? x + ls : x, y);
    gl.letterSpacing = "0px";
    return;
  }
  g.textAlign = "left";
  let w = 0;
  for (const ch of s) w += g.measureText(ch).width + ls;
  let cx = align === "right" ? x - w + ls : x;
  for (const ch of s) {
    g.fillText(ch, cx, y);
    cx += g.measureText(ch).width + ls;
  }
}
function wrapLines(
  g: CanvasRenderingContext2D,
  text: string,
  maxW: number,
): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (g.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

/** Canvas shorthand for a font at px (a monospace fallback for labels). */
function fontCss(F: FontInfo, px: number, mono = false) {
  const fam = familyCss(F.family);
  return `${F.style} ${F.weight} ${px.toFixed(2)}px ${mono ? fam.replace(SANS_STACK, "ui-monospace, Menlo, monospace") : fam}`;
}
/** Letter spacing in canvas px for type drawn at `px`: em follows the drawn size, px scales as the size does. */
const spacingOf = (F: FontInfo, px: number) =>
  F.lsEm * px + F.lsPx * (px / F.size);
function setSpacing(g: CanvasRenderingContext2D, ls: number) {
  const gl = g as CanvasRenderingContext2D & { letterSpacing?: string };
  if ("letterSpacing" in gl) gl.letterSpacing = `${ls.toFixed(2)}px`;
}

/**
 * The paper information sheet for one poster. Type sizes are px on the sheet at
 * the reference frame (a 567 px sheet), so they scale with the sheet.
 */
function paintInfo(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  item: PosterItem,
  index: number,
  T: FontInfo,
  B: FontInfo,
  M: FontInfo,
  ink: string,
  paper: string,
) {
  g.globalAlpha = 1;
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  g.fillStyle = ink;
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  const k = H / DEFAULT_CARD_HEIGHT;
  const L = 0.069 * W,
    R = 0.931 * W;
  // header: number and tag, in the Label Font
  const ms = M.size * k;
  const mls = spacingOf(M, ms);
  g.font = fontCss(M, ms, true);
  g.globalAlpha = 0.62;
  spacedText(
    g,
    "NO. " + String(index + 1).padStart(2, "0"),
    L,
    0.066 * H,
    mls,
    "left",
  );
  const tag = (item.tag || "").toUpperCase();
  if (tag) spacedText(g, tag, R, 0.066 * H, mls, "right");
  // title: the Title Font; a long one wraps (Line Height apart), a word too wide shrinks
  const title = item.title || "";
  let ts = T.size * k;
  g.font = fontCss(T, ts);
  setSpacing(g, spacingOf(T, ts));
  let widest = 0;
  for (const w of title.split(/\s+/))
    widest = Math.max(widest, g.measureText(w).width);
  if (widest > R - L) {
    ts *= (R - L) / widest;
    g.font = fontCss(T, ts);
    setSpacing(g, spacingOf(T, ts));
  }
  const tLines = wrapLines(g, title, R - L).slice(0, 3);
  setSpacing(g, 0);
  g.globalAlpha = 1;
  const tPitch = ts * T.lh;
  for (let i = 0; i < tLines.length; i++)
    spacedText(
      g,
      tLines[i],
      L,
      0.27 * H + i * tPitch,
      spacingOf(T, ts),
      "left",
    );
  // description: the Body Font, below the title's last line
  const ds = B.size * k;
  const dls = spacingOf(B, ds);
  g.font = fontCss(B, ds);
  setSpacing(g, dls);
  const lines = wrapLines(g, item.description || "", 0.62 * W);
  setSpacing(g, 0);
  const top = 0.355 * H + Math.max(0, tLines.length - 1) * tPitch;
  const pitch = ds * B.lh;
  const maxLines = Math.max(
    0,
    Math.floor((0.77 * H - top) / Math.max(pitch, 1)) + 1,
  );
  g.globalAlpha = 0.74;
  for (let i = 0; i < Math.min(lines.length, maxLines); i++)
    spacedText(g, lines[i], L, top + i * pitch, dls, "left");
  // table: Label Font, rows Line Height apart (kept on the sheet)
  const rows: [string, string][] = [
    ["YEAR", item.year || ""],
    ["FORMAT", item.format || ""],
    ["INK", item.ink || ""],
  ];
  const rp = ms * M.lh;
  const y0 = Math.min(0.795 * H, 0.965 * H - 2.6 * rp);
  g.font = fontCss(M, ms, true);
  for (let i = 0; i < 3; i++) {
    const y = y0 + i * rp;
    g.globalAlpha = 0.16;
    g.fillRect(L, y, R - L, Math.max(1, 0.0016 * H));
    if (!rows[i][1]) continue;
    const by = y + rp * 0.6;
    g.globalAlpha = 0.5;
    spacedText(g, rows[i][0], L, by, mls, "left");
    g.globalAlpha = 0.92;
    spacedText(g, rows[i][1].toUpperCase(), R, by, mls, "right");
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------

const SHEET_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in float aCav;
layout(location=3) in vec2 aUv;
uniform mat4 uMV;
uniform mat4 uProj;
uniform vec4 uPlace;   // cos, sin of Angle; offset in NDC
uniform vec2 uPivot;
uniform float uAspect;
uniform vec3 uShadow;  // NDC offset x, y at rest; growth per unit of height
uniform float uLift;
out vec2 vUv;
out vec3 vN;
out vec3 vV;
out float vCav;
void main() {
  vec4 w = uMV * vec4(aPos, 1.0);
  vV = w.xyz;
  vN = mat3(uMV) * aNor;
  vUv = aUv;
  vCav = aCav;
  vec4 c = uProj * w;
  vec2 q = (c.xy - uPivot * c.w) * vec2(uAspect, 1.0);
  q = vec2(uPlace.x * q.x + uPlace.y * q.y, -uPlace.y * q.x + uPlace.x * q.y);
  c.xy = q / vec2(uAspect, 1.0) + (uPivot + uPlace.zw) * c.w;
  // shadow pass only: the silhouette shifted down-right, further for raised cloth
  float hgt = max(aPos.z, 0.0) + uLift;
  c.xy += uShadow.xy * (1.0 + uShadow.z * hgt) * c.w;
  gl_Position = c;
}`;

const SHEET_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vN;
in vec3 vV;
in float vCav;
uniform sampler2D uArt;
uniform vec2 uHalf;
uniform float uRad;
uniform vec3 uLight;
uniform float uRestWrap;
uniform float uRestSpec;
uniform float uSheen;
uniform float uGrain;
uniform vec2 uTexel;
uniform float uGhost;
uniform float uGhostA;
uniform float uAlpha;
uniform float uShadowPass;
out vec4 o;
float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 m = (vUv - 0.5) * (uHalf * 2.0);
  float d = sdRound(m, uHalf, uRad);
  float aa = max(length(vec2(dFdx(d), dFdy(d))), 1e-5);
  float a = clamp(0.5 - d / aa, 0.0, 1.0);
  vec4 garment = texture(uArt, vUv, -0.4);
  a *= garment.a;
  if (a <= 0.02) discard;
  if (uShadowPass > 0.5) { o = vec4(a * uAlpha); return; }
  vec3 N = normalize(vN);
  bool front = gl_FrontFacing;
  if (!front) N = -N;
  vec3 V = normalize(-vV);
  float ndl = dot(N, uLight);
  float wrap = clamp((ndl + 0.35) / 1.35, 0.0, 1.0);
  float s = (0.4 + 0.7 * wrap) / (0.4 + 0.7 * uRestWrap);
  float spec = pow(max(dot(N, normalize(uLight + V)), 0.0), 18.0);
  vec3 art = garment.rgb;
  // weave: a fine, faint per-texel speckle in the cloth's own coordinates
  float gr = (hash(floor(vUv / uTexel)) - 0.5) * uGrain;
  vec3 col = art * (1.0 + gr) * s * (1.0 - 0.45 * vCav);
  col += vec3(max(spec - uRestSpec, 0.0) * uSheen);
  if (!front) col *= 0.82;
  col = clamp(col, 0.0, 1.0);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 ghost = vec3(mix(0.344, 0.736, lum));
  col = mix(col, ghost, uGhost);
  float al = a * mix(1.0, uGhostA, uGhost) * uAlpha;
  o = vec4(col * al, al);
}`;

const QUAD_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;
const BLUR_FS = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform vec2 uScale;
out vec4 o;
void main() {
  vec2 p = vUv * uScale;
  float s = texture(uTex, p).r * 0.2270;
  s += (texture(uTex, p + uStep * 1.3846).r + texture(uTex, p - uStep * 1.3846).r) * 0.3162;
  s += (texture(uTex, p + uStep * 3.2308).r + texture(uTex, p - uStep * 3.2308).r) * 0.0703;
  o = vec4(s);
}`;
const SHADE_FS = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uStrength;
uniform vec2 uScale;
out vec4 o;
void main() {
  float a = clamp(texture(uTex, vUv * uScale).r, 0.0, 1.0) * uStrength;
  o = vec4(0.0, 0.0, 0.0, a);
}`;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface LiveProps {
  onReady?: () => void;
  onError?: (error: Error) => void;
  autoScroll: number;
  crease: number;
  items: PosterItem[];
  font: FontInfo;
  bodyFont: FontInfo;
  labelFont: FontInfo;
  textColor: string;
  background: string;
  spacing: number;
  cardWidth: number;
  cardHeight: number;
  radius: number;
  look: Look;
  placement: Placement;
  interaction: Interaction;
  crumple: number;
  transition: Transition;
  adv: Advanced;
}

export default function CrumpleCarousel({
  items = [],
  background = "#111111",
  font,
  bodyFont,
  labelFont,
  textColor = "#161616",
  spacing = 5,
  cardWidth = 400,
  cardHeight = 500,
  radius = 0,
  look,
  placement,
  interaction,
  crumple,
  transition = { mass: 1, type: "spring", damping: 32, stiffness: 280 },
  advanced,
  style,
  autoScroll = 0.075,
  crease = 0.055,
  ariaLabel = "Explore Sava clothing",
  className,
  onReady,
  onError,
}: CrumpleCarouselProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const list = Array.isArray(items)
    ? items.filter((it) => it && typeof it === "object")
    : [];
  const F = readFont(font);
  const live: LiveProps = {
    onReady,
    onError,
    autoScroll: clamp(num(autoScroll, 0.075), -0.5, 0.5),
    crease: clamp(num(crease, 0.055), 0, 0.2),
    items: list.length ? list : DEFAULT_ITEMS,
    font: F,
    bodyFont: readFont(bodyFont, DEFAULT_BODY_FONT),
    labelFont: readFont(labelFont, DEFAULT_LABEL_FONT),
    textColor,
    background,
    spacing,
    cardWidth,
    cardHeight,
    radius,
    look: { ...DEFAULT_LOOK, ...look, shadow: 0 },
    placement: { ...DEFAULT_PLACEMENT, ...placement },
    interaction: {
      ...DEFAULT_INTERACTION,
      ...interaction,
      wheel: false,
      open: false,
    },
    crumple: num(
      interaction?.crumple,
      num(crumple, DEFAULT_INTERACTION.crumple),
    ),
    transition: transition || DEFAULT_TRANSITION,
    adv: { ...DEFAULT_ADVANCED, ...advanced },
  };
  const liveRef = useRef(live);
  liveRef.current = live;
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    wakeRef.current();
  });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    return startEngine(root, canvas, liveRef, wakeRef);
  }, []);

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        aspectRatio: `${REF_W} / ${REF_H}`,
        overflow: "hidden",
        background,
        touchAction: "pan-y",
        userSelect: "none",
        WebkitUserSelect: "none",
        outline: "none",
        cursor: live.interaction.drag ? "grab" : "default",
        ...style,
      }}
    >
      <span
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: "hidden",
          clipPath: "inset(50%)",
          whiteSpace: "nowrap",
        }}
      >
        Drag left or right, or use the arrow keys, to explore{" "}
        {live.items
          .map((item) => item.title)
          .filter(Boolean)
          .join(", ")}
        .
      </span>
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

interface Sheet {
  id: number;
  pos: Float32Array;
  prev: Float32Array;
  nor: Float32Array;
  fine: Float32Array;
  fineNor: Float32Array;
  inter: Float32Array;
  vbo: WebGLBuffer | null;
  vao: WebGLVertexArrayObject | null;
  /** 0 flat at rest (shared mesh), 1 simulating, 2 frozen in its own shape. */
  state: number;
  dirty: boolean;
  crumple: number;
  /** Static wrinkle it keeps at rest (the paper). */
  rest: number;
  ph: Float64Array;
  t: number;
  /** Pointer dent: local point, local velocity, amount. */
  hx: number;
  hy: number;
  hvx: number;
  hvy: number;
  ha: number;
  /** Seconds it has spent calm (not crumpling, not dented). */
  calm: number;
  /** Frame motion in the sheet's own axes (velocity and acceleration, card heights). */
  vx: number;
  vy: number;
  vz: number;
  ax: number;
  ay: number;
  az: number;
  /** Last model origin and its velocity (world), for the frame motion. */
  ox: number;
  oy: number;
  oz: number;
  ovx: number;
  ovy: number;
  ovz: number;
  seen: number;
  model: M4;
}

interface Art {
  key: string;
  canvas: HTMLCanvasElement;
  tex: WebGLTexture | null;
  ready: boolean;
  uploaded: boolean;
  loaded?: boolean;
}

function startEngine(
  root: HTMLDivElement,
  canvas: HTMLCanvasElement,
  liveRef: MutableRefObject<LiveProps>,
  wakeRef: MutableRefObject<() => void>,
): () => void {
  let gl: WebGL2RenderingContext | null = null;
  let disposed = false;
  let readyNotified = false;
  let errorNotified = false;
  let focused = false;

  // ---- topology ----
  const skirtUv = (i: number, n: number) =>
    i <= 0 ? -SKIRT : i >= n + 1 ? 1 + SKIRT : (i - 1) / (n - 1);
  const uvs = new Float32Array(RP * 2);
  for (let r = 0; r < RY; r++)
    for (let c = 0; c < RX; c++) {
      uvs[(r * RX + c) * 2] = skirtUv(c, FX);
      uvs[(r * RX + c) * 2 + 1] = skirtUv(r, FY);
    }
  const idx = new Uint16Array((RX - 1) * (RY - 1) * 6);
  {
    let k = 0;
    for (let r = 0; r < RY - 1; r++)
      for (let c = 0; c < RX - 1; c++) {
        const a = r * RX + c,
          b = a + 1,
          d = a + RX,
          e = d + 1;
        idx[k++] = a;
        idx[k++] = d;
        idx[k++] = b;
        idx[k++] = b;
        idx[k++] = d;
        idx[k++] = e;
      }
  }
  /** Cubic B-spline weights for the REFINE samples per span (t = j / REFINE), plus t = 1. */
  const bsW = new Float64Array((REFINE + 1) * 4);
  for (let j = 0; j <= REFINE; j++) {
    const t = j / REFINE,
      t2 = t * t,
      t3 = t2 * t,
      o = j * 4;
    bsW[o] = ((1 - t) * (1 - t) * (1 - t)) / 6;
    bsW[o + 1] = (3 * t3 - 6 * t2 + 4) / 6;
    bsW[o + 2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6;
    bsW[o + 3] = t3 / 6;
  }
  const refineRows = new Float32Array(NY * FX * 3);

  const cPairs: number[] = [];
  const cK: number[] = [];
  const addC = (a: number, b: number, k: number) => {
    cPairs.push(a, b);
    cK.push(k);
  };
  for (let r = 0; r < NY; r++)
    for (let c = 0; c < NX; c++) {
      const i = r * NX + c;
      if (c + 1 < NX) addC(i, i + 1, K_STRETCH);
      if (r + 1 < NY) addC(i, i + NX, K_STRETCH);
      if (c + 1 < NX && r + 1 < NY) {
        addC(i, i + NX + 1, K_SHEAR);
        addC(i + 1, i + NX, K_SHEAR);
      }
      if (c + 2 < NX) addC(i, i + 2, K_BEND);
      if (r + 2 < NY) addC(i, i + 2 * NX, K_BEND);
    }
  const NC = cK.length;
  const cA = new Uint16Array(NC),
    cB = new Uint16Array(NC);
  const cStiff = new Float32Array(cK);
  for (let k = 0; k < NC; k++) {
    cA[k] = cPairs[2 * k];
    cB[k] = cPairs[2 * k + 1];
  }
  const cRest = new Float32Array(NC);
  const home = new Float32Array(NP * 3);
  const homeNor = new Float32Array(NP * 3);
  const restInter = new Float32Array(RP * VSTRIDE);
  let aspectA = NaN;
  function buildHome(A: number) {
    if (A === aspectA) return false;
    aspectA = A;
    for (let r = 0; r < NY; r++)
      for (let c = 0; c < NX; c++) {
        const i = r * NX + c;
        home[i * 3] = (c / (NX - 1) - 0.5) * A;
        home[i * 3 + 1] = 0.5 - r / (NY - 1);
        home[i * 3 + 2] = 0;
        homeNor[i * 3 + 2] = 1;
      }
    for (let i = 0; i < RP; i++) {
      const o = i * VSTRIDE;
      restInter[o] = (uvs[i * 2] - 0.5) * A;
      restInter[o + 1] = 0.5 - uvs[i * 2 + 1];
      restInter[o + 2] = 0;
      restInter[o + 3] = 0;
      restInter[o + 4] = 0;
      restInter[o + 5] = 1;
      restInter[o + 6] = 0;
    }
    for (let k = 0; k < NC; k++) {
      const a = cA[k] * 3,
        b = cB[k] * 3;
      cRest[k] = Math.hypot(home[b] - home[a], home[b + 1] - home[a + 1]);
    }
    return true;
  }
  buildHome(DEFAULT_CARD_WIDTH / DEFAULT_CARD_HEIGHT);

  // ---- state ----
  let W = 1,
    H = 1;
  let shown = 1;
  let resScale = 1;
  let bufW = 0,
    bufH = 0;
  let visible = document.visibilityState !== "hidden";
  let inView = typeof IntersectionObserver === "undefined";
  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let clock = 0;
  let u = 0; // row position, slots
  let uv = 0; // row velocity, slots/s
  let ua = 0;
  let uT = 0; // row target
  let wheelAt = -10;
  let wheelPending = false;
  // open state
  let sel: number | null = null; // slot of the opened poster
  let openE = 0; // open progress (framer-motion; may overshoot)
  let openTo = 0;
  let openPrev = 0;
  let openVel = 0;
  let openCtl: { stop: () => void } | null = null;
  let infoItem = -1;

  // pointer
  let pX = 0,
    pY = 0;
  let pIn = false;
  let pMoved = false;
  let pLastMove = -10;
  let pu = 0.5,
    pv = 0.5;
  let down: {
    id: number;
    x: number;
    y: number;
    t: number;
    u0: number;
    moved: boolean;
  } | null = null;
  const vHist = new Float64Array(16); // time, target pairs
  let vHistN = 0,
    vHistI = 0;
  const rect = { left: 0, top: 0, width: 1, height: 1 };
  let rectStale = true;

  const sheets = new Map<number, Sheet>();
  const pool: Sheet[] = [];
  let info: Sheet | null = null;

  // ---- GL resources ----
  let prog: WebGLProgram | null = null;
  let blurProg: WebGLProgram | null = null;
  let shadeProg: WebGLProgram | null = null;
  let uni: Record<string, WebGLUniformLocation | null> = {};
  let ubl: Record<string, WebGLUniformLocation | null> = {};
  let ush: Record<string, WebGLUniformLocation | null> = {};
  let uvBuf: WebGLBuffer | null = null;
  let idxBuf: WebGLBuffer | null = null;
  let restVbo: WebGLBuffer | null = null;
  let restVao: WebGLVertexArrayObject | null = null;
  let restDirty = true;
  let fallbackTex: WebGLTexture | null = null;
  let aniso: {
    TEXTURE_MAX_ANISOTROPY_EXT: number;
    MAX_TEXTURE_MAX_ANISOTROPY_EXT: number;
  } | null = null;
  let maxAniso = 1;
  let maxTex = 2048;
  const arts = new Map<number, Art>(); // item index → print
  const infoArts = new Map<string, Art>();
  let texLong = TEX_BUCKETS[1];
  let fontEpoch = 0;
  let fontKeyLoaded = "";

  const proj = m4();
  const view = m4();
  const mv = m4();
  const tmpA = m4();
  const tmpB = m4();
  const contentM = m4();
  const qa = new Float64Array(4),
    qb = new Float64Array(4),
    qc = new Float64Array(4);

  function compile(type: number, src: string) {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, src);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS) && !gl!.isContextLost())
      console.warn("CrumpleCarousel shader:", gl!.getShaderInfoLog(s));
    return s;
  }
  function link(vs: string, fs: string) {
    const g = gl!;
    const p = g.createProgram()!;
    g.attachShader(p, compile(g.VERTEX_SHADER, vs));
    g.attachShader(p, compile(g.FRAGMENT_SHADER, fs));
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) {
      if (!g.isContextLost())
        console.warn("CrumpleCarousel link:", g.getProgramInfoLog(p));
      return null;
    }
    return p;
  }
  function makeVao(vbo: WebGLBuffer) {
    const g = gl!;
    const vao = g.createVertexArray();
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, vbo);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 3, g.FLOAT, false, VSTRIDE * 4, 0);
    g.enableVertexAttribArray(1);
    g.vertexAttribPointer(1, 3, g.FLOAT, false, VSTRIDE * 4, 12);
    g.enableVertexAttribArray(2);
    g.vertexAttribPointer(2, 1, g.FLOAT, false, VSTRIDE * 4, 24);
    g.bindBuffer(g.ARRAY_BUFFER, uvBuf);
    g.enableVertexAttribArray(3);
    g.vertexAttribPointer(3, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, idxBuf);
    g.bindVertexArray(null);
    return vao;
  }
  function initGL(): boolean {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return false;
    const g = gl;
    prog = link(SHEET_VS, SHEET_FS);
    blurProg = link(QUAD_VS, BLUR_FS);
    shadeProg = link(QUAD_VS, SHADE_FS);
    if (!prog || !blurProg || !shadeProg) return false;
    uni = {};
    for (const n of [
      "uMV",
      "uProj",
      "uPlace",
      "uPivot",
      "uAspect",
      "uShadow",
      "uLift",
      "uArt",
      "uHalf",
      "uRad",
      "uLight",
      "uRestWrap",
      "uRestSpec",
      "uSheen",
      "uGrain",
      "uTexel",
      "uGhost",
      "uGhostA",
      "uAlpha",
      "uShadowPass",
    ])
      uni[n] = g.getUniformLocation(prog, n);
    ubl = {
      uTex: g.getUniformLocation(blurProg, "uTex"),
      uStep: g.getUniformLocation(blurProg, "uStep"),
      uScale: g.getUniformLocation(blurProg, "uScale"),
    };
    ush = {
      uTex: g.getUniformLocation(shadeProg, "uTex"),
      uStrength: g.getUniformLocation(shadeProg, "uStrength"),
      uScale: g.getUniformLocation(shadeProg, "uScale"),
    };
    uvBuf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, uvBuf);
    g.bufferData(g.ARRAY_BUFFER, uvs, g.STATIC_DRAW);
    idxBuf = g.createBuffer();
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, idxBuf);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, idx, g.STATIC_DRAW);
    restVbo = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, restVbo);
    g.bufferData(g.ARRAY_BUFFER, restInter, g.DYNAMIC_DRAW);
    restVao = makeVao(restVbo!);
    restDirty = false;
    aniso = g.getExtension("EXT_texture_filter_anisotropic") as typeof aniso;
    maxAniso = aniso
      ? Math.min(8, g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1)
      : 1;
    maxTex = g.getParameter(g.MAX_TEXTURE_SIZE) || 2048;
    timerExt = g.getExtension(
      "EXT_disjoint_timer_query_webgl2",
    ) as typeof timerExt;
    queries.length = 0;
    gpuEma = 0;
    fallbackTex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, fallbackTex);
    g.texImage2D(
      g.TEXTURE_2D,
      0,
      g.RGBA,
      1,
      1,
      0,
      g.RGBA,
      g.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0]),
    );
    for (const s of [...sheets.values(), ...pool]) {
      s.vbo = null;
      s.vao = null;
      s.dirty = true;
    }
    if (info) {
      info.vbo = null;
      info.vao = null;
      info.dirty = true;
    }
    for (const a of arts.values()) {
      a.tex = null;
      a.uploaded = false;
    }
    for (const a of infoArts.values()) {
      a.tex = null;
      a.uploaded = false;
    }
    msFbo = msColor = msDepth = rsFbo = rsColor = null;
    shTex = [null, null];
    shFbo = [null, null];
    targetW = targetH = 0;
    shW = shH = 0;
    g.clearColor(0, 0, 0, 0);
    return true;
  }

  // ---- prints ----
  function bucketFor(px: number) {
    const cap = Math.min(TEX_BUCKETS[TEX_BUCKETS.length - 1], maxTex);
    for (const b of TEX_BUCKETS) if (b >= px) return Math.min(b, cap);
    return cap;
  }
  function texSize() {
    const A = aspectA;
    const TH = texLong;
    return [Math.max(1, Math.round(TH * Math.min(A, 2))), TH];
  }
  let bakesLeft = 1;
  function artKey(item: PosterItem | undefined, i: number) {
    const src = imageOf(item);
    return (
      (src ? src + "|" + offsetOf(item) : "empty") +
      "@" +
      aspectA.toFixed(3) +
      "#" +
      texLong
    );
  }
  /** The print for item i; a missing or stale one is baked when a bake is allowed this frame. */
  function artFor(i: number, item: PosterItem | undefined): Art | null {
    const key = artKey(item, i);
    let e = arts.get(i);
    if (e && e.key === key) return e;
    if (bakesLeft <= 0) return e && e.ready ? e : null;
    bakesLeft--;
    const [TW, TH] = texSize();
    const cv = e ? e.canvas : document.createElement("canvas");
    cv.width = TW;
    cv.height = TH;
    const old = e;
    e = {
      key,
      canvas: cv,
      tex: old ? old.tex : null,
      ready: false,
      uploaded: false,
    };
    arts.set(i, e);
    const entry = e;
    const g2 = cv.getContext("2d");
    if (!g2) return null;
    const src = imageOf(item);
    if (!src) {
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.clearRect(0, 0, TW, TH);
      // Missing imagery stays transparent; never substitute a rectangular poster.
      entry.ready = true;
    } else {
      g2.clearRect(0, 0, TW, TH);
      entry.ready = true;
      const im = new window.Image();
      im.crossOrigin = "anonymous";
      im.decoding = "async";
      im.onload = () => {
        if (disposed || arts.get(i) !== entry) return;
        // Contain the whole garment on a transparent cloth mesh.
        const sw = im.naturalWidth,
          sh = im.naturalHeight;
        if (!sw || !sh) return;
        const s = Math.min(TW / sw, TH / sh) * 0.96;
        const dw = sw * s,
          dh = sh * s;
        const shift = (clamp(offsetOf(item), -250, 250) / 250) * TH * 0.25;
        g2.clearRect(0, 0, TW, TH);
        g2.drawImage(im, (TW - dw) / 2, (TH - dh) / 2 + shift, dw, dh);
        entry.uploaded = false;
        entry.loaded = true;
        wake();
      };
      im.onerror = () => {
        if (!disposed && arts.get(i) === entry) wake();
      };
      im.src = src;
    }
    return entry;
  }
  function infoKey(i: number, L: LiveProps) {
    const it = L.items[mod(i, L.items.length)] || {};
    const F = L.font;
    return [
      i,
      it.title,
      it.description,
      it.tag,
      it.year,
      it.format,
      it.ink,
      JSON.stringify(F),
      JSON.stringify(L.bodyFont),
      JSON.stringify(L.labelFont),
      L.textColor,
      L.look.paper,
      aspectA.toFixed(3),
      texLong,
      fontEpoch,
    ].join("|");
  }
  function infoArtFor(i: number, L: LiveProps, force: boolean): Art | null {
    const key = infoKey(i, L);
    const have = infoArts.get(key);
    if (have) return have;
    if (!force && bakesLeft <= 0) return null;
    bakesLeft--;
    const [TW, TH] = texSize();
    const cv = document.createElement("canvas");
    cv.width = TW;
    cv.height = TH;
    const g2 = cv.getContext("2d");
    if (!g2) return null;
    const ii = mod(i, L.items.length);
    paintInfo(
      g2,
      TW,
      TH,
      L.items[ii] || {},
      ii,
      L.font,
      L.bodyFont,
      L.labelFont,
      L.textColor,
      L.look.paper,
    );
    const e: Art = { key, canvas: cv, tex: null, ready: true, uploaded: false };
    // keep a few: the opened one and the ones beside the centre
    if (infoArts.size >= 4) {
      const first = infoArts.keys().next().value as string;
      const old = infoArts.get(first);
      if (old && old.tex && gl) gl.deleteTexture(old.tex);
      infoArts.delete(first);
    }
    infoArts.set(key, e);
    return e;
  }
  function upload(e: Art) {
    const g = gl!;
    if (!e.tex) e.tex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, e.tex);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, e.canvas);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    if (aniso)
      g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    e.uploaded = true;
  }

  // ---- fonts: load the faces the canvas draws with, then re-bake ----
  function syncFonts(L: LiveProps) {
    const faces = [L.font, L.bodyFont, L.labelFont];
    const key = faces
      .map((F) => F.family + "|" + F.weight + "|" + F.style)
      .join("/");
    if (key === fontKeyLoaded) return;
    fontKeyLoaded = key;
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    // the stylesheet first (with the weight and italic asked for), then the exact faces drawn
    const jobs: Promise<unknown>[] = faces.map((F) =>
      ensureGoogleFont(F.family, [F.weight], F.style === "italic"),
    );
    jobs.push(ensureGoogleFont(POSTER_FACE, [700], false));
    Promise.all(jobs)
      .then(() => {
        if (!fonts) return;
        return Promise.all([
          ...faces.map((F) => fonts.load(fontCss(F, 64), "Ag 01")),
          fonts.load(`700 64px ${familyCss(POSTER_FACE)}`, "FOLD"),
        ]);
      })
      .catch(() => undefined)
      .then(() => {
        if (disposed || fontKeyLoaded !== key) return;
        fontEpoch++;
        wake();
      });
  }
  const onFontsDone = () => {
    fontEpoch++;
    wake();
  };
  // No external fonts are needed for transparent garments.

  // ---- sheets ----
  function newSheet(id: number): Sheet {
    const ph = new Float64Array(8);
    return {
      id,
      pos: new Float32Array(NP * 3),
      prev: new Float32Array(NP * 3),
      nor: new Float32Array(NP * 3),
      fine: new Float32Array(RP * 3),
      fineNor: new Float32Array(RP * 3),
      inter: new Float32Array(RP * VSTRIDE),
      vbo: null,
      vao: null,
      state: 0,
      dirty: true,
      crumple: 0,
      rest: 0,
      ph,
      t: 0,
      hx: 0,
      hy: 0,
      hvx: 0,
      hvy: 0,
      ha: 0,
      calm: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      ax: 0,
      ay: 0,
      az: 0,
      ox: NaN,
      oy: 0,
      oz: 0,
      ovx: 0,
      ovy: 0,
      ovz: 0,
      seen: 0,
      model: m4(),
    };
  }
  function seedSheet(s: Sheet, id: number) {
    s.id = id;
    // golden-ratio phases: neighbours never fold alike
    for (let k = 0; k < s.ph.length; k++)
      s.ph[k] = ((id * 0.618034 + k * 0.381966) % 1) * Math.PI * 2 + k;
    s.t = (mod(id, 97) * 1.37) % 20;
  }
  function resetSheet(s: Sheet) {
    s.pos.set(home);
    s.prev.set(home);
    s.nor.set(homeNor);
    s.state = 0;
    s.dirty = true;
    s.crumple = 0;
    s.ha = 0;
    s.calm = 0;
    s.ox = NaN;
  }
  function acquire(id: number) {
    let s = sheets.get(id);
    if (s) return s;
    s = pool.pop() || newSheet(id);
    seedSheet(s, id);
    resetSheet(s);
    if (restWrinkle > 0) {
      s.rest = restWrinkle;
      targets(s);
      s.pos.set(tgt);
      s.prev.set(tgt);
      s.state = 2;
      s.dirty = true;
    }
    s.seen = drawn;
    sheets.set(id, s);
    return s;
  }

  // ---- crumple field: where each particle wants to be ----
  const tgt = new Float32Array(NP * 3);
  function targets(s: Sheet) {
    const c = s.crumple,
      rw = s.rest,
      t = s.t,
      ph = s.ph;
    if (c < 1e-4 && rw < 1e-5) {
      tgt.set(home);
      return;
    }
    const g = GATHER * c;
    const sk = Math.sin(0.6 * t + ph[2]);
    const gx = 1 - g * (1 + 0.35 * sk),
      gy = 1 - g * (1 - 0.35 * sk);
    const tw = c * TWIST * Math.sin(0.5 * t + ph[3]);
    const ct = Math.cos(tw),
      st = Math.sin(tw);
    const cx = c * 0.08 * Math.sin(0.9 * t + ph[0]),
      cy = c * 0.08 * Math.cos(0.7 * t + ph[1]);
    const zA = c * FOLD_Z;
    for (let i = 0; i < NP; i++) {
      const j = i * 3;
      const x0 = home[j],
        y0 = home[j + 1];
      let x = x0 * gx,
        y = y0 * gy;
      const xr = ct * x - st * y,
        yr = st * x + ct * y;
      x = xr + cx + c * 0.05 * Math.sin(7 * y0 + 1.7 * t + ph[4]);
      y = yr + cy + c * 0.05 * Math.sin(6 * x0 - 1.3 * t + ph[5]);
      let z = 0;
      if (zA > 0)
        z =
          zA *
          (Math.sin(5.3 * x0 + 3.1 * y0 + 1.6 * t + ph[0]) +
            0.7 * Math.sin(-3.7 * x0 + 6.3 * y0 - 2.1 * t + ph[2]) +
            0.45 * Math.sin(9.1 * x0 - 7.7 * y0 + 2.9 * t + ph[4]));
      if (rw > 0)
        z +=
          rw *
          (Math.sin(6.1 * x0 + 2.3 * y0 + ph[6]) * 0.6 +
            Math.sin(-2.9 * x0 + 7.4 * y0 + ph[7]) * 0.4 +
            Math.sin(11 * x0 + 9 * y0 + ph[1]) * 0.25);
      tgt[j] = x;
      tgt[j + 1] = y;
      tgt[j + 2] = z;
    }
  }
  function computeNormals(
    p: Float32Array,
    n: Float32Array,
    gx: number,
    gy: number,
    stride: number,
    cav: Float32Array | null,
  ) {
    for (let r = 0; r < gy; r++) {
      const r0 = r > 0 ? r - 1 : r,
        r1 = r < gy - 1 ? r + 1 : r;
      for (let c = 0; c < gx; c++) {
        const c0 = c > 0 ? c - 1 : c,
          c1 = c < gx - 1 ? c + 1 : c;
        const xa = (r * gx + c1) * 3,
          xb = (r * gx + c0) * 3;
        const ya = (r0 * gx + c) * 3,
          yb = (r1 * gx + c) * 3;
        const ax = p[xa] - p[xb],
          ay = p[xa + 1] - p[xb + 1],
          az = p[xa + 2] - p[xb + 2];
        const bx = p[ya] - p[yb],
          by = p[ya + 1] - p[yb + 1],
          bz = p[ya + 2] - p[yb + 2];
        let nx = ay * bz - az * by,
          ny = az * bx - ax * bz,
          nz = ax * by - ay * bx;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        const i = (r * gx + c) * 3;
        n[i] = nx;
        n[i + 1] = ny;
        n[i + 2] = nz;
        if (cav) {
          // cavity: neighbours standing above this point along its normal → a crease
          const o = (r * gx + c) * 3;
          const lx = (p[xa] + p[xb] + p[ya] + p[yb]) * 0.25 - p[o];
          const ly =
            (p[xa + 1] + p[xb + 1] + p[ya + 1] + p[yb + 1]) * 0.25 - p[o + 1];
          const lz =
            (p[xa + 2] + p[xb + 2] + p[ya + 2] + p[yb + 2]) * 0.25 - p[o + 2];
          cav[(r * gx + c) * stride] = clamp(
            (lx * nx + ly * ny + lz * nz) * 900,
            0,
            1,
          );
        }
      }
    }
  }
  /** Sim grid → drawn grid: cubic B-spline across then down (phantom ends 2P0 − P1), then the skirt. */
  function refine(p: Float32Array, out: Float32Array) {
    const t = refineRows;
    for (let r = 0; r < NY; r++)
      for (let C = 0; C < FX; C++) {
        let c = Math.floor(C / REFINE),
          j = C - c * REFINE;
        if (c > NX - 2) {
          c = NX - 2;
          j = REFINE;
        }
        const w = j * 4,
          o = (r * FX + C) * 3,
          i1 = (r * NX + c) * 3,
          i2 = i1 + 3;
        for (let k = 0; k < 3; k++) {
          const p1 = p[i1 + k],
            p2 = p[i2 + k];
          const p0 = c > 0 ? p[i1 - 3 + k] : 2 * p1 - p2;
          const p3 = c + 2 < NX ? p[i2 + 3 + k] : 2 * p2 - p1;
          t[o + k] =
            bsW[w] * p0 + bsW[w + 1] * p1 + bsW[w + 2] * p2 + bsW[w + 3] * p3;
        }
      }
    for (let R = 0; R < FY; R++) {
      let r = Math.floor(R / REFINE),
        j = R - r * REFINE;
      if (r > NY - 2) {
        r = NY - 2;
        j = REFINE;
      }
      const w = j * 4;
      for (let C = 0; C < FX; C++) {
        const o = ((R + 1) * RX + C + 1) * 3,
          i1 = (r * FX + C) * 3,
          i2 = i1 + FX * 3;
        for (let k = 0; k < 3; k++) {
          const p1 = t[i1 + k],
            p2 = t[i2 + k];
          const p0 = r > 0 ? t[i1 - FX * 3 + k] : 2 * p1 - p2;
          const p3 = r + 2 < NY ? t[i2 + FX * 3 + k] : 2 * p2 - p1;
          out[o + k] =
            bsW[w] * p0 + bsW[w + 1] * p1 + bsW[w + 2] * p2 + bsW[w + 3] * p3;
        }
      }
    }
    const kx = SKIRT * (FX - 1),
      ky = SKIRT * (FY - 1);
    for (let R = 1; R <= FY; R++) {
      const row = R * RX * 3;
      for (let k = 0; k < 3; k++) {
        const e0 = out[row + 3 + k],
          e1 = out[row + 6 + k];
        out[row + k] = e0 + (e0 - e1) * kx;
        const f0 = out[row + FX * 3 + k],
          f1 = out[row + (FX - 1) * 3 + k];
        out[row + (FX + 1) * 3 + k] = f0 + (f0 - f1) * kx;
      }
    }
    for (let C = 0; C < RX; C++) {
      for (let k = 0; k < 3; k++) {
        const e0 = out[(RX + C) * 3 + k],
          e1 = out[(2 * RX + C) * 3 + k];
        out[C * 3 + k] = e0 + (e0 - e1) * ky;
        const f0 = out[(FY * RX + C) * 3 + k],
          f1 = out[((FY - 1) * RX + C) * 3 + k];
        out[((FY + 1) * RX + C) * 3 + k] = f0 + (f0 - f1) * ky;
      }
    }
  }

  function simulate(s: Sheet, L: LiveProps) {
    const { pos, prev, nor } = s;
    targets(s);
    computeNormals(pos, nor, NX, NY, 3, null);
    const settle = clamp(L.adv.settle, 0.1, 3);
    const w0 = 6.5 / settle;
    // a crumpling sheet follows its gathering targets quickly (the folds buckle in ~0.1 s)
    const kHome = w0 * w0 * (1 + 1.2 * Math.min(s.crumple, 1));
    const damp = 1 - Math.min(0.5, 1.1 * w0 * H_STEP);
    const flut = clamp(L.adv.flutter, 0, 10) / 5;
    const h2 = H_STEP * H_STEP;
    const ax = -s.ax * flut * 0.35,
      ay = -s.ay * flut * 0.35,
      az = -s.az * flut * 0.35;
    const fvx = s.vx,
      fvy = s.vy,
      fvz = s.vz;
    const hov = s.ha > 1e-3;
    const hR2 = 1 / (HOVER_R * HOVER_R);
    const hs = s.ha;
    for (let i = 0; i < NP; i++) {
      const j = i * 3;
      const x = pos[j],
        y = pos[j + 1],
        z = pos[j + 2];
      const vx = (x - prev[j]) / H_STEP,
        vy = (y - prev[j + 1]) / H_STEP,
        vz = (z - prev[j + 2]) / H_STEP;
      let fx = kHome * (tgt[j] - x) + ax;
      let fy = kHome * (tgt[j + 1] - y) + ay;
      let fz = kHome * (tgt[j + 2] - z) + az;
      // air: relative wind pushes along the normal
      const nx = nor[j],
        ny = nor[j + 1],
        nz = nor[j + 2];
      const dn = -(vx + fvx) * nx - (vy + fvy) * ny - (vz + fvz) * nz;
      fx += AIR_DRAG * flut * dn * nx;
      fy += AIR_DRAG * flut * dn * ny;
      fz += AIR_DRAG * flut * dn * nz;
      if (hov) {
        const dx = s.hx - home[j],
          dy = s.hy - home[j + 1];
        const d2 = (dx * dx + dy * dy) * hR2;
        if (d2 < 6) {
          const w = Math.exp(-d2) * hs;
          fx += w * (HOVER_DRAG * s.hvx + HOVER_PINCH * (s.hx - x));
          fy += w * (HOVER_DRAG * s.hvy + HOVER_PINCH * (s.hy - y));
          fz -= w * HOVER_PRESS;
        }
      }
      prev[j] = x;
      prev[j + 1] = y;
      prev[j + 2] = z;
      pos[j] = x + vx * H_STEP * damp + fx * h2;
      pos[j + 1] = y + vy * H_STEP * damp + fy * h2;
      pos[j + 2] = z + vz * H_STEP * damp + fz * h2;
    }
    for (let it = 0; it < ITERATIONS; it++) {
      for (let k = 0; k < NC; k++) {
        const a = cA[k] * 3,
          b = cB[k] * 3;
        const dx = pos[b] - pos[a],
          dy = pos[b + 1] - pos[a + 1],
          dz = pos[b + 2] - pos[a + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (len < 1e-9) continue;
        const q = ((len - cRest[k]) / len) * 0.5 * cStiff[k];
        pos[a] += dx * q;
        pos[a + 1] += dy * q;
        pos[a + 2] += dz * q;
        pos[b] -= dx * q;
        pos[b + 1] -= dy * q;
        pos[b + 2] -= dz * q;
      }
    }
    // Shape matching once it stops crumpling: a flap folded flat over itself feels its
    // springs only in-plane and would stay folded; easing every point (and its previous
    // position, so no speed is added) toward its target lifts any fold out.
    // Once it has been calm for a moment the blend firms up past what the constraints
    // can hold against, so no fold survives; until then the cloth settles on its own.
    if (s.crumple < 0.02 && !hov) s.calm += H_STEP;
    else s.calm = 0;
    const boost = clamp((s.calm - 0.2) / 0.5, 0, 1) * 0.2;
    const blend =
      (1 - Math.exp(-H_STEP / (settle * 0.3))) *
        (1 - clamp(s.crumple * 3, 0, 1)) *
        (hov ? 0.3 : 1) +
      boost;
    if (blend > 1e-4)
      for (let j = 0; j < NP * 3; j++) {
        const d = (tgt[j] - pos[j]) * blend;
        pos[j] += d;
        prev[j] += d;
      }
    s.t += H_STEP;
    s.dirty = true;
  }

  // ---- camera, poses, placement ----
  const cam = new Float64Array(3);
  const cR = new Float64Array(3),
    cU = new Float64Array(3),
    cF = new Float64Array(3);
  const dir = new Float64Array(3);
  const cardX = new Float64Array(3),
    cardY = new Float64Array(3),
    cardZ = new Float64Array(3);
  let fS = 1; // focal length in S units
  let S = 1;
  let aspect = 1;
  let hh = 1,
    hw = 0.75; // card world height / width
  let spW = ROW_SPACING;
  const pivot = { x: 0, y: 0 };
  let placeCos = 1,
    placeSin = 0,
    offX = 0,
    offY = 0;
  function updateCamera(L: LiveProps) {
    const A = L.adv;
    aspect = W / Math.max(H, 1);
    S = Math.min(H, W / REF_ASPECT);
    const fov = (clamp(A.fov, 10, 90) * Math.PI) / 180;
    fS = 0.5 / Math.tan(fov / 2);
    // keep the fitted framing at any lens: distance follows the focal length
    const D =
      CAM_DIST * (Math.tan((32.107 * Math.PI) / 360) / Math.tan(fov / 2));
    const az = (CAM_AZ * Math.PI) / 180,
      el = (CAM_EL * Math.PI) / 180,
      roll = (CAM_ROLL * Math.PI) / 180;
    const dx = Math.cos(el) * Math.sin(az),
      dy = -Math.cos(el) * Math.cos(az),
      dz = Math.sin(el);
    cam[0] = TARGET_X + D * dx;
    cam[1] = TARGET_Y + D * dy;
    cam[2] = D * dz;
    cF[0] = -dx;
    cF[1] = -dy;
    cF[2] = -dz;
    // right = fwd × z
    let rx = cF[1],
      ry = -cF[0],
      rz = 0;
    const rl = Math.hypot(rx, ry) || 1;
    rx /= rl;
    ry /= rl;
    // up = right × fwd
    const ux = ry * cF[2] - rz * cF[1],
      uy = rz * cF[0] - rx * cF[2],
      uz = rx * cF[1] - ry * cF[0];
    const cr = Math.cos(roll),
      sr = Math.sin(roll);
    cR[0] = rx * cr + ux * sr;
    cR[1] = ry * cr + uy * sr;
    cR[2] = rz * cr + uz * sr;
    cU[0] = -rx * sr + ux * cr;
    cU[1] = -ry * sr + uy * cr;
    cU[2] = -rz * sr + uz * cr;
    // view: rows right, up, −fwd
    view.fill(0);
    view[0] = cR[0];
    view[4] = cR[1];
    view[8] = cR[2];
    view[1] = cU[0];
    view[5] = cU[1];
    view[9] = cU[2];
    view[2] = -cF[0];
    view[6] = -cF[1];
    view[10] = -cF[2];
    view[12] = -(cR[0] * cam[0] + cR[1] * cam[1] + cR[2] * cam[2]);
    view[13] = -(cU[0] * cam[0] + cU[1] * cam[1] + cU[2] * cam[2]);
    view[14] = cF[0] * cam[0] + cF[1] * cam[1] + cF[2] * cam[2];
    view[15] = 1;
    // projection: focal fS·S px, contained frame (S) on both axes
    const near = 0.05,
      far = 60;
    proj.fill(0);
    proj[0] = (2 * fS * S) / W;
    proj[5] = (2 * fS * S) / H;
    proj[10] = (far + near) / (near - far);
    proj[11] = -1;
    proj[14] = (2 * far * near) / (near - far);
    // the row and the cards' lean
    const phi = (ROW_DIR * Math.PI) / 180;
    dir[0] = Math.cos(phi);
    dir[1] = Math.sin(phi);
    dir[2] = 0;
    const a = phi + (CARD_TURN * Math.PI) / 180;
    const b = (clamp(A.lean, 0, 85) * Math.PI) / 180;
    const ux0 = Math.cos(a),
      uy0 = Math.sin(a);
    cardX[0] = ux0 * Math.cos(b);
    cardX[1] = uy0 * Math.cos(b);
    cardX[2] = Math.sin(b);
    cardY[0] = -uy0;
    cardY[1] = ux0;
    cardY[2] = 0;
    cardZ[0] = cardX[1] * cardY[2] - cardX[2] * cardY[1];
    cardZ[1] = cardX[2] * cardY[0] - cardX[0] * cardY[2];
    cardZ[2] = cardX[0] * cardY[1] - cardX[1] * cardY[0];
    hh = clamp(L.cardHeight, 40, 4000) / PX_PER_UNIT;
    hw = clamp(L.cardWidth, 30, 4000) / PX_PER_UNIT;
    spW = ROW_SPACING * hh * (0.6 + 0.08 * clamp(L.spacing, 0, 10));
    // Placement: Tilt leans the content about the camera's right axis through the
    // centre card; Angle and the offsets act on the projected picture about it.
    const P = L.placement;
    const tl = (clamp(P.tilt, -60, 60) * Math.PI) / 180;
    rotAbout(contentM, cR, -tl, 0, 0, 0);
    const pc = viewProject(0, 0, 0);
    pivot.x = pc.x;
    pivot.y = pc.y;
    const ang = (clamp(P.angle, -180, 180) * Math.PI) / 180;
    placeCos = Math.cos(ang);
    placeSin = Math.sin(ang);
    offX = (clamp(P.x, -50, 50) / 100) * 2;
    offY = (-clamp(P.y, -50, 50) / 100) * 2;
  }
  /** out = rotation by `ang` about unit axis k through point (px, py, pz). Positive tips the top away. */
  function rotAbout(
    out: M4,
    k: Float64Array,
    ang: number,
    px: number,
    py: number,
    pz: number,
  ) {
    const c = Math.cos(ang),
      s = Math.sin(ang),
      t = 1 - c;
    const x = k[0],
      y = k[1],
      z = k[2];
    out.fill(0);
    out[0] = t * x * x + c;
    out[1] = t * x * y + s * z;
    out[2] = t * x * z - s * y;
    out[4] = t * x * y - s * z;
    out[5] = t * y * y + c;
    out[6] = t * y * z + s * x;
    out[8] = t * x * z + s * y;
    out[9] = t * y * z - s * x;
    out[10] = t * z * z + c;
    out[12] = px - (out[0] * px + out[4] * py + out[8] * pz);
    out[13] = py - (out[1] * px + out[5] * py + out[9] * pz);
    out[14] = pz - (out[2] * px + out[6] * py + out[10] * pz);
    out[15] = 1;
  }
  const ndc = { x: 0, y: 0, w: 1 };
  /** World point → NDC before placement. */
  function viewProject(x: number, y: number, z: number) {
    const vx = view[0] * x + view[4] * y + view[8] * z + view[12];
    const vy = view[1] * x + view[5] * y + view[9] * z + view[13];
    const vz = view[2] * x + view[6] * y + view[10] * z + view[14];
    const w = -vz;
    ndc.x = (proj[0] * vx) / w;
    ndc.y = (proj[5] * vy) / w;
    ndc.w = w;
    return ndc;
  }
  /** World point → NDC with placement (for culling and the drag direction). */
  function project(x: number, y: number, z: number) {
    const ex =
      contentM[0] * x + contentM[4] * y + contentM[8] * z + contentM[12];
    const ey =
      contentM[1] * x + contentM[5] * y + contentM[9] * z + contentM[13];
    const ez =
      contentM[2] * x + contentM[6] * y + contentM[10] * z + contentM[14];
    viewProject(ex, ey, ez);
    const qx = (ndc.x - pivot.x) * aspect,
      qy = ndc.y - pivot.y;
    ndc.x = (placeCos * qx + placeSin * qy) / aspect + pivot.x + offX;
    ndc.y = -placeSin * qx + placeCos * qy + pivot.y + offY;
    return ndc;
  }
  /** Strip pose of a slot at row position u: card axes scaled by the card size, raised while crumpled. */
  function stripPose(out: M4, slot: number, lift: number) {
    const t = (slot - u) * spW;
    out[0] = cardX[0] * hh;
    out[1] = cardX[1] * hh;
    out[2] = cardX[2] * hh;
    out[3] = 0;
    out[4] = cardY[0] * hh;
    out[5] = cardY[1] * hh;
    out[6] = cardY[2] * hh;
    out[7] = 0;
    out[8] = cardZ[0] * hh;
    out[9] = cardZ[1] * hh;
    out[10] = cardZ[2] * hh;
    out[11] = 0;
    out[12] = t * dir[0];
    out[13] = t * dir[1];
    out[14] = lift * hh;
    out[15] = 1;
    return out;
  }
  /** Open pose: facing the camera at screen offset (sx, sy) in S units from the frame centre. */
  function openPose(out: M4, sx: number, sy: number, scale: number) {
    const d = fS / OPEN_H;
    const X = (sx * d) / fS,
      Y = (sy * d) / fS;
    const k = hh * scale;
    out[0] = cR[0] * k;
    out[1] = cR[1] * k;
    out[2] = cR[2] * k;
    out[3] = 0;
    out[4] = cU[0] * k;
    out[5] = cU[1] * k;
    out[6] = cU[2] * k;
    out[7] = 0;
    out[8] = -cF[0] * k;
    out[9] = -cF[1] * k;
    out[10] = -cF[2] * k;
    out[11] = 0;
    out[12] = cam[0] + cF[0] * d + cR[0] * X + cU[0] * Y;
    out[13] = cam[1] + cF[1] * d + cR[1] * X + cU[1] * Y;
    out[14] = cam[2] + cF[2] * d + cR[2] * X + cU[2] * Y;
    out[15] = 1;
    return out;
  }
  /** Blend two poses (same scale): position by t, rotation by slerp. */
  function blendPose(out: M4, a: M4, b: M4, t: number, scale: number) {
    const ka = 1 / Math.hypot(a[0], a[1], a[2]),
      kb = 1 / Math.hypot(b[0], b[1], b[2]);
    for (let i = 0; i < 11; i++) {
      tmpA[i] = a[i] * ka;
      tmpB[i] = b[i] * kb;
    }
    quatOf(tmpA, qa);
    quatOf(tmpB, qb);
    slerp(qa, qb, t, qc);
    setRot(out, qc);
    for (let i = 0; i < 11; i++) out[i] *= scale;
    out[12] = a[12] + (b[12] - a[12]) * t;
    out[13] = a[13] + (b[13] - a[13]) * t;
    out[14] = a[14] + (b[14] - a[14]) * t;
    out[15] = 1;
    return out;
  }
  const openA = m4(),
    openB = m4();

  // ---- picking: the pointer's ray met with each sheet's plane ----
  const hit = { id: 0, x: 0, y: 0, t: Infinity };
  const ray = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0 };
  function pointerRay() {
    const nx = pu * 2 - 1,
      ny = 1 - pv * 2;
    const a = (nx - pivot.x - offX) * aspect,
      b = ny - pivot.y - offY;
    const qx = placeCos * a - placeSin * b,
      qy = placeSin * a + placeCos * b;
    const ex = qx / aspect + pivot.x,
      ey = qy + pivot.y;
    // camera-space direction, then world, then undo the content tilt (its inverse = transpose)
    const cx = ex / proj[0],
      cy = ey / proj[5];
    let dx = cR[0] * cx + cU[0] * cy + cF[0],
      dy = cR[1] * cx + cU[1] * cy + cF[1],
      dz = cR[2] * cx + cU[2] * cy + cF[2];
    let ox = cam[0] - contentM[12],
      oy = cam[1] - contentM[13],
      oz = cam[2] - contentM[14];
    const m = contentM;
    ray.ox = m[0] * ox + m[1] * oy + m[2] * oz;
    ray.oy = m[4] * ox + m[5] * oy + m[6] * oz;
    ray.oz = m[8] * ox + m[9] * oy + m[10] * oz;
    ox = dx;
    oy = dy;
    dx = m[0] * ox + m[1] * oy + m[2] * dz;
    dy = m[4] * ox + m[5] * oy + m[6] * dz;
    dz = m[8] * ox + m[9] * oy + m[10] * dz;
    ray.dx = dx;
    ray.dy = dy;
    ray.dz = dz;
  }
  /** Test the ray against a sheet's model (pre-tilt world pose); keeps the nearest hit. */
  function testSheet(id: number, M: M4) {
    const nx = M[8],
      ny = M[9],
      nz = M[10];
    const den = ray.dx * nx + ray.dy * ny + ray.dz * nz;
    if (Math.abs(den) < 1e-9) return;
    const t =
      ((M[12] - ray.ox) * nx + (M[13] - ray.oy) * ny + (M[14] - ray.oz) * nz) /
      den;
    if (!(t > 0) || t >= hit.t) return;
    const rx = ray.ox + ray.dx * t - M[12],
      ry = ray.oy + ray.dy * t - M[13],
      rz = ray.oz + ray.dz * t - M[14];
    const s2 = M[0] * M[0] + M[1] * M[1] + M[2] * M[2];
    const lx = (rx * M[0] + ry * M[1] + rz * M[2]) / s2;
    const ly = (rx * M[4] + ry * M[5] + rz * M[6]) / s2;
    if (Math.abs(lx) > aspectA / 2 || Math.abs(ly) > 0.5) return;
    hit.t = t;
    hit.id = id;
    hit.x = lx;
    hit.y = ly;
  }

  // ---- sizing ----
  const ro = new ResizeObserver(() => {
    W = Math.max(1, root.clientWidth);
    H = Math.max(1, root.clientHeight);
    rectStale = true;
    const r = root.getBoundingClientRect();
    shown = clamp(r.width / W, 1, 2);
    wake();
  });
  ro.observe(root);
  W = Math.max(1, root.clientWidth);
  H = Math.max(1, root.clientHeight);
  function watchZoom(_on: boolean) {
    /* ResizeObserver owns sizing. */
  }
  function fullScale(L: LiveProps) {
    const dpr = Math.min(
      TOUCH_DEVICE ? 1.25 : 1.5,
      clamp(L.adv.pixelRatio, 0.5, 1.5),
      (typeof window !== "undefined" && window.devicePixelRatio) || 1,
    );
    let s = dpr * shown;
    const px = W * H * s * s;
    if (px > MAX_PIXELS) s *= Math.sqrt(MAX_PIXELS / px);
    return s;
  }
  let msFbo: WebGLFramebuffer | null = null;
  let msColor: WebGLRenderbuffer | null = null;
  let msDepth: WebGLRenderbuffer | null = null;
  let rsFbo: WebGLFramebuffer | null = null;
  let rsColor: WebGLRenderbuffer | null = null;
  let shTex: (WebGLTexture | null)[] = [null, null];
  let shFbo: (WebGLFramebuffer | null)[] = [null, null];
  let targetW = 0,
    targetH = 0;
  let shW = 0,
    shH = 0;
  let drawW = 1,
    drawH = 1;
  function sizeBuffer(L: LiveProps) {
    const g = gl!;
    const s = fullScale(L);
    const bw = Math.max(1, Math.round(W * s)),
      bh = Math.max(1, Math.round(H * s));
    if (bw !== bufW || bh !== bufH) {
      bufW = bw;
      bufH = bh;
      canvas.width = bw;
      canvas.height = bh;
    }
    if (bw !== targetW || bh !== targetH || !msFbo) {
      targetW = bw;
      targetH = bh;
      // folds and self-overlaps need multisampling; above 1.5 device px per px the
      // pixels themselves do half the work, and 2× halves the fill on small GPUs
      const samples = Math.min(2, g.getParameter(g.MAX_SAMPLES) || 0);
      if (!msFbo) {
        msFbo = g.createFramebuffer();
        msColor = g.createRenderbuffer();
        msDepth = g.createRenderbuffer();
        rsFbo = g.createFramebuffer();
        rsColor = g.createRenderbuffer();
      }
      g.bindRenderbuffer(g.RENDERBUFFER, rsColor);
      g.renderbufferStorage(g.RENDERBUFFER, g.RGBA8, bw, bh);
      g.bindFramebuffer(g.FRAMEBUFFER, rsFbo);
      g.framebufferRenderbuffer(
        g.FRAMEBUFFER,
        g.COLOR_ATTACHMENT0,
        g.RENDERBUFFER,
        rsColor,
      );
      g.bindRenderbuffer(g.RENDERBUFFER, msColor);
      g.renderbufferStorageMultisample(
        g.RENDERBUFFER,
        samples,
        g.RGBA8,
        bw,
        bh,
      );
      g.bindRenderbuffer(g.RENDERBUFFER, msDepth);
      g.renderbufferStorageMultisample(
        g.RENDERBUFFER,
        samples,
        g.DEPTH_COMPONENT24,
        bw,
        bh,
      );
      g.bindFramebuffer(g.FRAMEBUFFER, msFbo);
      g.framebufferRenderbuffer(
        g.FRAMEBUFFER,
        g.COLOR_ATTACHMENT0,
        g.RENDERBUFFER,
        msColor,
      );
      g.framebufferRenderbuffer(
        g.FRAMEBUFFER,
        g.DEPTH_ATTACHMENT,
        g.RENDERBUFFER,
        msDepth,
      );
      // shadow buffers at a quarter of the size
      shW = Math.max(1, Math.round(bw / 4));
      shH = Math.max(1, Math.round(bh / 4));
      for (let i = 0; L.look.shadow > 0 && i < 2; i++) {
        if (!shTex[i]) {
          shTex[i] = g.createTexture();
          shFbo[i] = g.createFramebuffer();
        }
        g.bindTexture(g.TEXTURE_2D, shTex[i]);
        g.texImage2D(
          g.TEXTURE_2D,
          0,
          g.RGBA,
          shW,
          shH,
          0,
          g.RGBA,
          g.UNSIGNED_BYTE,
          null,
        );
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        g.bindFramebuffer(g.FRAMEBUFFER, shFbo[i]);
        g.framebufferTexture2D(
          g.FRAMEBUFFER,
          g.COLOR_ATTACHMENT0,
          g.TEXTURE_2D,
          shTex[i],
          0,
        );
      }
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    drawW = Math.max(1, Math.round(bw * resScale));
    drawH = Math.max(1, Math.round(bh * resScale));
  }

  // ---- open / close ----
  function setOpen(to: number) {
    const L = liveRef.current;
    openTo = to;
    if (openCtl) openCtl.stop();
    openCtl = null;
    if (reduceMotion && reduceMotion.matches) {
      openE = to;
      if (to === 0) sel = null;
      wake();
      return;
    }
    const tr = { ...(L.transition || DEFAULT_TRANSITION) } as Transition & {
      velocity?: number;
    };
    if (
      (tr as { type?: string }).type === "spring" ||
      !(tr as { type?: string }).type
    )
      tr.velocity = openVel;
    openCtl = animate(openE, to, {
      ...(tr as object),
      onUpdate: (v: number) => {
        openE = v;
        wake();
      },
      onComplete: () => {
        openE = to;
        if (to === 0) sel = null;
        openCtl = null;
        wake();
      },
    } as Parameters<typeof animate>[2]) as unknown as { stop: () => void };
    wake();
  }
  function openSlot(slot: number) {
    const L = liveRef.current;
    if (!L.interaction.open) return;
    if (sel !== null && openE > 0.04) return;
    sel = slot;
    infoItem = mod(slot, L.items.length);
    // the paper starts as a crumpled ball where it will lie
    if (!info) info = newSheet(INFO_ID);
    seedSheet(info, INFO_ID + slot);
    info.id = INFO_ID;
    resetSheet(info);
    // crumple it for real (a few dozen steps from flat), so its folds are buckled cloth
    info.rest = 0;
    info.state = 1;
    if (!(reduceMotion && reduceMotion.matches)) {
      info.crumple = 1;
      for (let k = 0; k < 36; k++) simulate(info, L);
    }
    infoArtFor(slot, L, true);
    uT = u;
    setOpen(1);
  }
  function close() {
    if (sel === null || openTo === 0) return;
    setOpen(0);
  }

  // ---- pointer ----
  function onMove(e: PointerEvent) {
    pX = e.clientX;
    pY = e.clientY;
    pIn = true;
    pMoved = true;
    if (down && e.pointerId === down.id && !down.moved) {
      if (
        Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 &&
        (e.pointerType === "mouse" ||
          Math.abs(e.clientX - down.x) > Math.abs(e.clientY - down.y) * 1.15) &&
        liveRef.current.interaction.drag &&
        openTo === 0
      ) {
        down.moved = true;
        down.u0 = uT;
        vHistN = vHistI = 0;
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          /* nicety */
        }
        root.style.cursor = "grabbing";
      }
    }
    wake();
  }
  function onDown(e: PointerEvent) {
    if (e.button !== undefined && e.button > 0) return;
    pX = e.clientX;
    pY = e.clientY;
    pIn = true;
    pMoved = true;
    down = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      t: performance.now(),
      u0: uT,
      moved: false,
    };
    rectStale = true;
    wake();
  }
  function onUp(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    const d = down;
    down = null;
    root.style.cursor = "";
    if (d.moved) {
      // flick: release velocity carries the row on, then it lands on a whole slot
      let v = 0;
      if (vHistN >= 2) {
        const a = mod(vHistI - vHistN, 8),
          b = mod(vHistI - 1, 8);
        const dt = vHist[b * 2] - vHist[a * 2];
        if (dt > 1e-3) v = (vHist[b * 2 + 1] - vHist[a * 2 + 1]) / dt;
      }
      const coast = uT + clamp(v, -14, 14) * 0.2;
      uT = liveRef.current.autoScroll ? coast : Math.round(coast);
    }
    if (e.pointerType !== "mouse") pIn = false;
    wake();
  }
  function tap() {
    if (sel !== null && openTo === 1) {
      close();
      return;
    }
    readRect();
    pu = (pX - rect.left) / rect.width;
    pv = (pY - rect.top) / rect.height;
    const id = pick(liveRef.current);
    if (id !== null && id !== INFO_ID) openSlot(id);
  }
  function onLeave(e: PointerEvent) {
    if (down && e.pointerId === down.id && down.moved) return;
    pIn = false;
    wake();
  }
  function onCancel(e: PointerEvent) {
    if (down && e.pointerId === down.id) {
      down = null;
      uT = liveRef.current.autoScroll ? u : Math.round(uT);
    }
    pIn = false;
    root.style.cursor = "";
    wake();
  }
  function onWheel(e: WheelEvent) {
    const L = liveRef.current;
    if (!L.interaction.wheel || openTo === 1 || sel !== null) return;
    e.preventDefault();
    let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.deltaMode === 1) d *= 16;
    else if (e.deltaMode === 2) d *= H;
    const sens = Math.pow(
      2,
      (clamp(L.interaction.sensitivity, 0, 10) - 5) / 2.5,
    );
    uT = clamp(uT + (d / WHEEL_PX) * sens, u - 3, u + 3);
    wheelAt = clock;
    wheelPending = true;
    wake();
  }
  function onKey(e: KeyboardEvent) {
    const k = e.key;
    if (k === "Escape") {
      close();
      return;
    }
    if (sel !== null) {
      if (k === "Enter" || k === " ") {
        e.preventDefault();
        close();
      }
      return;
    }
    if (k === "ArrowRight") {
      e.preventDefault();
      uT = Math.round(uT) + 1;
      wake();
    } else if (k === "ArrowLeft") {
      e.preventDefault();
      uT = Math.round(uT) - 1;
      wake();
    } else if (
      (k === "Enter" || k === " ") &&
      liveRef.current.interaction.open
    ) {
      e.preventDefault();
      openSlot(Math.round(u));
    }
  }
  const onFocus = () => {
    focused = true;
    uT = u;
    uv = 0;
    wake();
  };
  const onBlur = (event: FocusEvent) => {
    if (
      event.relatedTarget instanceof Node &&
      root.contains(event.relatedTarget)
    )
      return;
    focused = false;
    wake();
  };
  root.addEventListener("focusin", onFocus);
  root.addEventListener("focusout", onBlur);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("pointercancel", onCancel);
  // Native page scrolling is never captured by the carousel.
  root.addEventListener("keydown", onKey);
  const onScroll = () => {
    rectStale = true;
  };
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  function readRect() {
    const r = root.getBoundingClientRect();
    rect.left = r.left;
    rect.top = r.top;
    rect.width = r.width || 1;
    rect.height = r.height || 1;
    rectStale = false;
  }

  // ---- visibility / context loss ----
  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver((en) => {
      inView = en[en.length - 1].isIntersecting;
      if (inView) wake();
      else sleep();
    });
    io.observe(root);
  }
  const onVis = () => {
    visible = document.visibilityState !== "hidden";
    if (visible) wake();
    else sleep();
  };
  document.addEventListener("visibilitychange", onVis);
  const onReduced = () => {
    if (reduceMotion?.matches) {
      down = null;
      uT = Math.round(u);
      uv = 0;
      for (const sheet of sheets.values()) resetSheet(sheet);
    }
    wake();
  };
  reduceMotion?.addEventListener("change", onReduced);
  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    readyNotified = false;
    liveRef.current.onError?.(
      new Error("Garment carousel graphics context was interrupted"),
    );
    sleep();
  };
  const onRestored = () => {
    lost = false;
    bufW = bufH = 0;
    wake();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  // ---- loop ----
  let raf = 0;
  let lastNow = 0;
  let lastDraw = 0;
  let acc = 0;
  let needDraw = true;
  let drawn = 0;
  const tickGaps = new Float64Array(15);
  const tickSort = new Float64Array(15);
  let tickN = 0,
    tickI = 0,
    lastTick = 0;
  let cadence = FRAME_MS;
  let everyN = 1;
  let level = 0;
  let upBanUntil = 0;
  let lastStepDown = -1e9;
  let overFrames = 0,
    underFrames = 0;
  let gpuEma = 0;
  let timerExt: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null =
    null;
  const queries: { q: WebGLQuery; level: number }[] = [];
  const gapHist = new Float64Array(9);
  const gapSort = new Float64Array(9);
  let gapI = 0,
    gapN = 0;
  let probe: { from: number; t: number; before: number } | null = null;
  let probeBanUntil = 0;
  function stepLevel(to: number, now: number) {
    if (to > level) {
      if (now - lastStepDown < 4000) upBanUntil = now + 30000;
      lastStepDown = now;
    }
    const r = RES_LEVELS[to] / RES_LEVELS[level];
    gpuEma *= r * r;
    level = to;
    overFrames = underFrames = 0;
  }
  function readQueries() {
    const g = gl;
    if (!g || !timerExt) return;
    while (queries.length) {
      const head = queries[0];
      if (!g.getQueryParameter(head.q, g.QUERY_RESULT_AVAILABLE)) break;
      queries.shift();
      const disjoint = g.getParameter(timerExt.GPU_DISJOINT_EXT);
      const ms = g.getQueryParameter(head.q, g.QUERY_RESULT) / 1e6;
      g.deleteQuery(head.q);
      if (disjoint || head.level !== level) continue;
      gpuEma = gpuEma ? gpuEma + (ms - gpuEma) * 0.15 : ms;
    }
  }
  function medianOf(src: Float64Array, n: number, scratch: Float64Array) {
    for (let i = 0; i < n; i++) {
      const v = src[i];
      let j = i - 1;
      while (j >= 0 && scratch[j] > v) {
        scratch[j + 1] = scratch[j];
        j--;
      }
      scratch[j + 1] = v;
    }
    return n ? scratch[n >> 1] : 0;
  }
  function wake() {
    if (disposed || lost) return;
    if (!raf) needDraw = true;
    if (!visible || !inView) return;
    watchZoom(false);
    if (!raf) {
      lastNow = performance.now();
      lastTick = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  wakeRef.current = wake;
  function sleep() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    watchZoom(false);
  }

  /** Which sheet is under the pointer (open sheets first), or null. */
  function pick(L: LiveProps): number | null {
    pointerRay();
    hit.t = Infinity;
    if (sel !== null) {
      const s = sheets.get(sel);
      if (s) testSheet(sel, s.model);
      if (info && infoAlpha > 0.5) testSheet(INFO_ID, info.model);
      if (hit.t < Infinity) return hit.id;
      if (openE > 0.5) return null;
    }
    for (const s of sheets.values()) {
      if (s.id === sel || s.seen < drawn - 1) continue;
      testSheet(s.id, s.model);
    }
    void L;
    return hit.t < Infinity ? hit.id : null;
  }

  let infoAlpha = 0;
  let restWrinkle = 0;
  let shScaleX = 1,
    shScaleY = 1;
  const order: Sheet[] = [];
  const orderZ = new Float64Array(32);

  function frame(now: number) {
    raf = 0;
    if (disposed || lost || !visible || !inView) return;
    if (!gl && !initGL()) {
      if (!errorNotified) {
        errorNotified = true;
        liveRef.current.onError?.(
          new Error("WebGL2 is unavailable for the garment carousel"),
        );
      }
      return;
    }
    const g = gl!;
    const L = liveRef.current;
    const reduced = !!(reduceMotion && reduceMotion.matches);
    const frameBudget =
      1000 / Math.min(TOUCH_DEVICE ? 30 : 60, clamp(L.adv.maxFps, 24, 60));

    // ---- pacing: whole vsyncs ----
    if (lastTick) {
      const tg = now - lastTick;
      if (tg > 2 && tg < 50) {
        tickGaps[tickI] = tg;
        tickI = (tickI + 1) % tickGaps.length;
        if (tickN < tickGaps.length) tickN++;
        cadence = medianOf(tickGaps, tickN, tickSort);
        const x = frameBudget / cadence + 0.1;
        if (x < everyN - 0.1 || x >= everyN + 1.1)
          everyN = Math.max(1, Math.floor(x));
      }
    }
    lastTick = now;
    if (lastDraw && !needDraw && now - lastDraw < (everyN - 0.5) * cadence) {
      raf = requestAnimationFrame(frame);
      return;
    }
    let dt = (now - lastNow) / 1000;
    lastNow = now;
    if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, 0.1);
    const whole = Math.round(dt / H_STEP);
    if (whole > 0 && Math.abs(dt - whole * H_STEP) < 0.0012)
      dt = whole * H_STEP;
    const gapMs = lastDraw ? now - lastDraw : 0;
    lastDraw = now;
    needDraw = false;
    drawn++;

    // Cutout mode has no text textures or external font requests.
    const A = clamp(L.cardWidth, 30, 4000) / clamp(L.cardHeight, 40, 4000);
    if (buildHome(clamp(A, 0.2, 3))) {
      for (const s of sheets.values()) resetSheet(s);
      if (info) resetSheet(info);
      restDirty = true;
    }
    updateCamera(L);
    restWrinkle = (clamp(L.adv.wrinkle, 0, 10) / 3) * WRINKLE;

    if (pMoved || rectStale || drawn % 30 === 0) {
      readRect();
      const sh = clamp(rect.width / W, 1, 2);
      if (Math.abs(sh - shown) > 0.02 * shown) shown = sh;
    }
    if (pMoved) {
      pu = (pX - rect.left) / rect.width;
      pv = (pY - rect.top) / rect.height;
      pLastMove = clock;
    }
    pMoved = false;

    // ---- the row's screen direction and px per slot, at the centre card ----
    const c0 = project(0, 0, 0);
    const x0 = c0.x,
      y0 = c0.y;
    const c1 = project(dir[0] * spW, dir[1] * spW, 0);
    const sdx = ((c1.x - x0) * W) / 2,
      sdy = (-(c1.y - y0) * H) / 2;
    const pxPerSlot = Math.max(20, Math.hypot(sdx, sdy));
    // drag: the row follows the pointer along its own diagonal
    const dragging = !!(down && down.moved);
    if (dragging && down) {
      const scale = rect.width / W;
      const mx = (pX - down.x) / scale,
        my = (pY - down.y) / scale;
      const along = (mx * sdx + my * sdy) / pxPerSlot;
      const sens = Math.pow(
        2,
        (clamp(L.interaction.sensitivity, 0, 10) - 5) / 2.5,
      );
      uT = down.u0 - (along / pxPerSlot) * sens;
      vHist[vHistI * 2] = now / 1000;
      vHist[vHistI * 2 + 1] = uT;
      vHistI = (vHistI + 1) % 8;
      if (vHistN < 8) vHistN++;
    }
    if (!reduced && L.autoScroll && !down && !focused) uT += L.autoScroll * dt;
    if (!L.autoScroll && wheelPending && clock - wheelAt > WHEEL_SNAP) {
      wheelPending = false;
      uT = Math.round(uT);
    }

    // ---- open progress ----
    const e = openE;
    if (dt > 0) openVel = (e - openPrev) / dt;
    openPrev = e;
    const eC = clamp(e, 0, 1);
    const ghost = sel !== null ? eC : 0;
    // the paper arrives early in the flight and leaves early in the return
    infoAlpha =
      sel === null
        ? 0
        : openTo === 1
          ? smoothstep(0.15, 0.6, e)
          : smoothstep(0.4, 0.85, e);

    // ---- physics on a fixed substep ----
    acc += dt;
    const omega = dragging ? DRAG_OMEGA : reduced ? 30 : ROW_OMEGA;
    let steps = 0;
    const crK = reduced ? 0 : clamp(L.crumple, 0, 10) / 6;
    while (acc >= H_STEP - 1e-9 && steps < MAX_STEPS) {
      acc = Math.max(0, acc - H_STEP);
      steps++;
      clock += H_STEP;
      ua = omega * omega * (uT - u) - 2 * omega * uv;
      uv += ua * H_STEP;
      u += uv * H_STEP;
      // a sheet off screen has nothing to show for its physics
      for (const s of sheets.values())
        if (s.state === 1 && (s.seen >= drawn - 1 || s.id === sel))
          simulate(s, L);
      if (info && info.state === 1 && sel !== null) simulate(info, L);
    }
    if (acc >= H_STEP) acc = 0;
    if (Math.abs(uT - u) < 1e-4 && Math.abs(uv) < 1e-3) {
      u = uT;
      uv = 0;
    }

    // ---- sheets in view, their poses and crumple ----
    const n = L.items.length;
    const speed = Math.abs(uv);
    const moveC = smoothstep(CRUMPLE_FROM, CRUMPLE_SPEED, speed);
    const kAtt = dt > 0 ? 1 - Math.exp(-dt / 0.07) : 0;
    // the crumple lets go over a time that follows Settle (0.38 s at its 0.8 s default)
    const settleK = clamp(L.adv.settle, 0.1, 3) / 0.8;
    const kRel = dt > 0 ? 1 - Math.exp(-dt / (0.38 * settleK)) : 0;
    const lo = Math.floor(u) - SLOTS_BACK,
      hi = Math.ceil(u) + SLOTS_AHEAD;
    for (let k = lo; k <= hi; k++) {
      if (k === sel) continue;
      // cull by the resting footprint (a crumpled sheet only shrinks)
      stripPose(tmpA, k, 0);
      let minX = 9,
        maxX = -9,
        minY = 9,
        maxY = -9,
        behind = false;
      for (let q = 0; q < 4; q++) {
        const lx = (q & 1 ? 0.6 : -0.6) * aspectA,
          ly = q & 2 ? 0.6 : -0.6;
        const p = project(
          tmpA[0] * lx + tmpA[4] * ly + tmpA[12],
          tmpA[1] * lx + tmpA[5] * ly + tmpA[13],
          tmpA[2] * lx + tmpA[6] * ly + tmpA[14],
        );
        if (p.w <= 0.05) behind = true;
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
      if (behind || maxX < -1.05 || minX > 1.05 || maxY < -1.05 || minY > 1.05)
        continue;
      acquire(k).seen = drawn;
    }
    const selSheet = sel !== null ? acquire(sel) : null;
    if (selSheet) selSheet.seen = drawn;
    // hover: the sheet under a moving pointer is dented there
    const hoverK = reduced || TOUCH_DEVICE ? 0 : clamp(L.interaction.hover, 0, 10) / 5;
    const wrinkleAmp = restWrinkle;
    let hovId: number | null = null;
    if (hoverK > 0 && pIn && !dragging && clock - pLastMove < 0.3) {
      // models from the previous frame are close enough to pick with
      hovId = pick(L);
    }
    for (const s of sheets.values()) {
      const isSel = s.id === sel;
      if (s.seen < drawn && !isSel) continue;
      let want = Math.max(
        reduced ? 0 : L.crease,
        moveC * crK * (0.78 + 0.22 * Math.sin(s.ph[0] * 3.1)) * (1 - ghost),
      );
      if (isSel)
        want = Math.max(
          want * (1 - eC),
          clamp(Math.abs(openVel) * OPEN_CRUMPLE, 0, 1) * Math.max(crK, 0.35),
        );
      s.crumple += (want - s.crumple) * (want > s.crumple ? kAtt : kRel);
      // a linear tail ends the release cleanly instead of creeping toward zero
      if (want < s.crumple)
        s.crumple = Math.max(want, s.crumple - (dt * 0.08) / settleK);
      if (s.crumple < 0.003 && want === 0) s.crumple = 0;
      if (s.crumple > 0) s.state = 1;
      const rw = wrinkleAmp;
      if (Math.abs(s.rest - rw) > 1e-7) {
        s.rest = rw;
        if (s.state !== 0 || rw > 0) s.state = 1;
      }
    }
    if (info && sel !== null) {
      const want = reduced
        ? 0
        : (openTo === 1 ? Math.pow(1 - eC, 0.8) : Math.min(1, (1 - eC) * 2.5)) *
          Math.max(crK, 0.5);
      // the paper unfolds faster than the cloth flattens: smooth by ~0.7 s
      const kPaper = dt > 0 ? 1 - Math.exp(-dt / (0.16 * settleK)) : 0;
      info.crumple +=
        (want - info.crumple) * (want > info.crumple ? kAtt : kPaper);
      if (want < info.crumple)
        info.crumple = Math.max(want, info.crumple - (dt * 0.15) / settleK);
      if (info.crumple < 0.003 && want === 0) info.crumple = 0;
      info.rest = wrinkleAmp * 1.25;
      info.state = 1;
    }
    // pointer dent on the hovered sheet; the others ease off
    const hk = dt > 0 ? 1 - Math.exp(-dt / 0.08) : 0;
    const all =
      info && sel !== null ? [...sheets.values(), info] : sheets.values();
    for (const s of all) {
      const tgtA =
        s.id === hovId && (s.id === sel || s.id === INFO_ID || sel === null)
          ? hoverK
          : 0;
      if (tgtA > 0) {
        const lx = hit.x,
          ly = hit.y;
        const spd = dt > 0 ? 1 / dt : 0;
        if (s.ha < 1e-3) {
          s.hx = lx;
          s.hy = ly;
        }
        // local pointer velocity (card heights / s), eased
        const vx = (lx - s.hx) * spd,
          vy = (ly - s.hy) * spd;
        s.hvx += (clamp(vx, -6, 6) - s.hvx) * 0.5;
        s.hvy += (clamp(vy, -6, 6) - s.hvy) * 0.5;
        s.hx = lx;
        s.hy = ly;
        s.state = 1;
      } else {
        s.hvx *= 0.8;
        s.hvy *= 0.8;
      }
      s.ha += (tgtA - s.ha) * hk;
      if (s.ha < 1e-3 && tgtA === 0) s.ha = 0;
    }

    // poses (pre-tilt world), frame motion in the sheet's own axes
    const liftOf = (s: Sheet) => LIFT * s.crumple;
    for (const s of sheets.values()) {
      if (s.id === sel) {
        stripPose(openA, s.id, liftOf(s) * (1 - eC));
        const sx = OPEN_CX - (OPEN_H * hw + OPEN_GAP) / 2;
        openPose(openB, sx, OPEN_CY, 1);
        blendPose(s.model, openA, openB, e, hh);
      } else stripPose(s.model, s.id, liftOf(s));
      frameMotion(s, dt);
    }
    if (info && sel !== null) {
      const sx = OPEN_CX + (OPEN_H * hw + OPEN_GAP) / 2;
      openPose(info.model, sx + 0.04 * (1 - eC), OPEN_CY, 0.86 + 0.14 * eC);
      frameMotion(info, dt);
    }

    // ---- sleep: a sheet that has settled stops costing anything ----
    const toFree: Sheet[] = [];
    const settleSheet = (s: Sheet) => {
      if (s.state !== 1 || s.crumple > 0 || s.ha > 0) return;
      targets(s);
      let md = 0,
        ms = 0;
      const p = s.pos,
        q = s.prev;
      for (let j = 0; j < NP * 3; j++) {
        const d = Math.abs(p[j] - tgt[j]);
        if (d > md) md = d;
        const v = Math.abs(p[j] - q[j]);
        if (v > ms) ms = v;
      }
      // still, or calm for a while and on its resting shape (the shape blend and the
      // constraints can hold a sub-pixel shimmer between them): lay it at rest exactly
      if (
        (md < SLEEP_DISP && ms < SLEEP_STEP) ||
        (s.calm > 0.6 && md < SLEEP_DISP * 2)
      ) {
        if (s.rest > 0) {
          s.pos.set(tgt);
          s.prev.set(tgt);
          s.dirty = true;
          s.state = 2;
        } else resetSheet(s);
      }
    };
    for (const s of sheets.values()) {
      // off screen: back to the pool (it comes back in its resting shape when seen again)
      if (s.id !== sel && s.seen < drawn) {
        toFree.push(s);
        continue;
      }
      settleSheet(s);
    }
    if (info && sel !== null) settleSheet(info);
    for (const s of toFree) {
      sheets.delete(s.id);
      resetSheet(s);
      pool.push(s);
    }

    // ---- resolution ladder ----
    let anyAwake = false;
    for (const s of sheets.values()) if (s.state === 1) anyAwake = true;
    if (info && sel !== null && info.state === 1) anyAwake = true;
    const rowMoving = Math.abs(uT - u) > 1e-4 || Math.abs(uv) > 1e-3;
    const inMotion = rowMoving || anyAwake || dragging || !!openCtl;
    const target = Math.max(frameBudget, everyN * cadence);
    readQueries();
    if (inMotion && gapMs > 0) {
      gapHist[gapI] = gapMs;
      gapI = (gapI + 1) % gapHist.length;
      if (gapN < gapHist.length) gapN++;
      if (timerExt) {
        if (gpuEma > 0.8 * target) {
          underFrames = 0;
          if (++overFrames > 20 && level < RES_LEVELS.length - 1)
            stepLevel(level + 1, now);
        } else {
          overFrames = 0;
          const up = level > 0 ? RES_LEVELS[level - 1] / RES_LEVELS[level] : 1;
          if (
            level > 0 &&
            gpuEma * up * up < 0.55 * target &&
            now > upBanUntil
          ) {
            if (++underFrames > 150) stepLevel(level - 1, now);
          } else underFrames = 0;
        }
      }
      if (gapN === gapHist.length) {
        const med = medianOf(gapHist, gapN, gapSort);
        const late = med > 1.35 * Math.min(target, 33.4);
        if (probe) {
          if (now - probe.t > 1500) {
            if (med > probe.before * 0.87) {
              level = probe.from;
              probeBanUntil = now + 30000;
            }
            probe = null;
          }
        } else if (
          late &&
          level < RES_LEVELS.length - 1 &&
          now > probeBanUntil
        ) {
          probe = { from: level, t: now, before: med };
          level++;
          gapN = 0;
        }
      }
    } else if (!inMotion) overFrames = underFrames = 0;
    resScale = inMotion ? RES_LEVELS[level] : 1;

    // ---- prints: one size for all, enough for the opened sheet ----
    const fsc = fullScale(L);
    const want = bucketFor(
      OPEN_H * Math.max(hh, hw / Math.max(aspectA, 0.2)) * S * fsc * 1.08,
    );
    if (want !== texLong && (!inMotion || want > texLong)) texLong = want;
    bakesLeft = drawn < 4 ? 12 : inMotion ? 1 : 3;

    // ---- draw ----
    sizeBuffer(L);
    let query: WebGLQuery | null = null;
    if (restDirty) {
      g.bindBuffer(g.ARRAY_BUFFER, restVbo);
      g.bufferSubData(g.ARRAY_BUFFER, 0, restInter);
      restDirty = false;
    }
    // order: strip far → near (by camera depth), then the opened pair
    order.length = 0;
    for (const s of sheets.values()) {
      if (s.id === sel || s.seen !== drawn) continue;
      mul(tmpA, contentM, s.model);
      mul(mv, view, tmpA);
      const z = mv[14];
      let j = order.length - 1;
      order.push(s);
      orderZ[order.length - 1] = z;
      while (j >= 0 && orderZ[j] > z) {
        orderZ[j + 1] = orderZ[j];
        order[j + 1] = order[j];
        j--;
      }
      orderZ[j + 1] = z;
      order[j + 1] = s;
      if (order.length >= orderZ.length) break;
    }
    let pending = false;
    // uploads: meshes of awake sheets
    const prep = (s: Sheet) => {
      if (s.state === 0) return;
      if (!s.vbo) {
        s.vbo = g.createBuffer();
        g.bindBuffer(g.ARRAY_BUFFER, s.vbo);
        g.bufferData(g.ARRAY_BUFFER, s.inter.byteLength, g.DYNAMIC_DRAW);
        s.vao = makeVao(s.vbo!);
        s.dirty = true;
      }
      if (s.dirty) {
        refine(s.pos, s.fine);
        const it = s.inter;
        computeNormals(s.fine, s.fineNor, RX, RY, 1, cavScratch);
        const p = s.fine,
          nn = s.fineNor;
        for (let i = 0; i < RP; i++) {
          const o = i * VSTRIDE;
          it[o] = p[i * 3];
          it[o + 1] = p[i * 3 + 1];
          it[o + 2] = p[i * 3 + 2];
          it[o + 3] = nn[i * 3];
          it[o + 4] = nn[i * 3 + 1];
          it[o + 5] = nn[i * 3 + 2];
          it[o + 6] = cavScratch[i];
        }
        g.bindBuffer(g.ARRAY_BUFFER, s.vbo);
        g.bufferSubData(g.ARRAY_BUFFER, 0, it);
        s.dirty = false;
      }
    };
    for (const s of order) prep(s);
    if (selSheet) prep(selSheet);
    if (info && sel !== null) prep(info);

    // textures
    const items = L.items;
    const texOf = (s: Sheet): WebGLTexture | null => {
      if (s.id === INFO_ID || s === info) {
        const a = infoArtFor(sel === null ? 0 : sel, L, false);
        if (!a) {
          pending = true;
          return lastInfoTex || fallbackTex;
        }
        if (!a.uploaded) upload(a);
        lastInfoTex = a.tex;
        return a.tex;
      }
      const ii = mod(s.id, n);
      const a = artFor(ii, items[ii]);
      if (!a || a.key !== artKey(items[ii], ii)) pending = true;
      if (!a) return fallbackTex;
      if (!a.uploaded && a.ready) upload(a);
      return a.tex || fallbackTex;
    };

    g.useProgram(prog);
    g.uniformMatrix4fv(uni.uProj, false, proj);
    g.uniform4f(uni.uPlace, placeCos, placeSin, offX, offY);
    g.uniform2f(uni.uPivot, pivot.x, pivot.y);
    g.uniform1f(uni.uAspect, aspect);
    g.uniform2f(uni.uHalf, aspectA / 2, 0.5);
    g.uniform1f(
      uni.uRad,
      clamp(L.radius, 0, 400) / clamp(L.cardHeight, 40, 4000),
    );
    g.uniform3f(uni.uLight, LIGHT[0], LIGHT[1], LIGHT[2]);
    const lk = L.look;
    g.uniform1f(uni.uSheen, (clamp(lk.sheen, 0, 10) / 10) * 0.32);
    g.uniform1f(uni.uGrain, (clamp(lk.grain, 0, 10) / 10) * 0.09);
    const [TW, TH] = texSize();
    g.uniform2f(
      uni.uTexel,
      1 / Math.max(1, TW * 0.5),
      1 / Math.max(1, TH * 0.5),
    );
    g.uniform1f(uni.uGhostA, clamp(L.adv.ghost, 0, 100) / 100);
    g.activeTexture(g.TEXTURE0);
    g.uniform1i(uni.uArt, 0);

    const drawSheet = (
      s: Sheet,
      ghostAmt: number,
      alpha: number,
      shadowPass: boolean,
      tex: WebGLTexture | null,
    ) => {
      mul(tmpA, contentM, s.model);
      mul(mv, view, tmpA);
      g.uniformMatrix4fv(uni.uMV, false, mv);
      // rest shading: flat reads at its true colour in any pose
      const k = 1 / Math.hypot(mv[8], mv[9], mv[10]);
      const nx = mv[8] * k,
        ny = mv[9] * k,
        nz = mv[10] * k;
      const ndl = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      g.uniform1f(uni.uRestWrap, clamp((ndl + 0.35) / 1.35, 0, 1));
      const hx = LIGHT[0],
        hy = LIGHT[1],
        hz = LIGHT[2] + 1;
      const hl = Math.hypot(hx, hy, hz);
      g.uniform1f(
        uni.uRestSpec,
        Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 18),
      );
      g.uniform1f(uni.uGhost, ghostAmt);
      g.uniform1f(uni.uAlpha, alpha);
      g.uniform1f(
        uni.uLift,
        shadowPass
          ? s.id === sel
            ? 0.12 * eC + liftOf(s)
            : s === info
              ? 0.12
              : liftOf(s)
          : 0,
      );
      g.bindTexture(g.TEXTURE_2D, tex || fallbackTex);
      g.bindVertexArray(s.state === 0 ? restVao : s.vao);
      g.drawElements(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0);
    };

    // GPU time is taken over the passes only: the CPU's mesh building above would
    // otherwise count as idle GPU time and push the ladder down for nothing
    if (timerExt && inMotion && queries.length < 4) {
      query = g.createQuery();
      if (query) g.beginQuery(timerExt.TIME_ELAPSED_EXT, query);
    }
    // 1. shadows: silhouettes into a quarter-size target, blurred
    const shadowK = (clamp(lk.shadow, 0, 10) / 10) * 0.5;
    const haveShadow = shadowK > 0 && shFbo[0] && shFbo[1];
    if (haveShadow) {
      const qs = shW / Math.max(1, bufW);
      g.bindFramebuffer(g.FRAMEBUFFER, shFbo[0]);
      g.viewport(
        0,
        0,
        Math.max(1, Math.round(drawW * qs)),
        Math.max(1, Math.round(drawH * qs)),
      );
      g.clear(g.COLOR_BUFFER_BIT);
      g.disable(g.DEPTH_TEST);
      g.enable(g.BLEND);
      g.blendEquation(g.MAX);
      g.blendFunc(g.ONE, g.ONE);
      g.uniform1f(uni.uShadowPass, 1);
      const sOff = 0.011 * S,
        grow = 2.6;
      g.uniform3f(uni.uShadow, ((0.45 * sOff) / W) * 2, (-sOff / H) * 2, grow);
      g.disable(g.CULL_FACE);
      for (const s of order) drawSheet(s, 0, 1 - ghost, true, texOf(s));
      if (selSheet) drawSheet(selSheet, 0, 1, true, null);
      if (info && sel !== null && infoAlpha > 0)
        drawSheet(info, 0, infoAlpha, true, null);
      g.blendEquation(g.FUNC_ADD);
      // blur
      g.useProgram(blurProg);
      g.uniform1i(ubl.uTex, 0);
      const blurPx = Math.max(1, 0.016 * S * fsc * resScale * qs);
      const vw = Math.max(1, Math.round(drawW * qs)),
        vh = Math.max(1, Math.round(drawH * qs));
      shScaleX = vw / shW;
      shScaleY = vh / shH;
      g.uniform2f(ubl.uScale, shScaleX, shScaleY);
      g.disable(g.BLEND);
      g.bindVertexArray(null);
      for (let pass = 0; pass < 2; pass++) {
        g.bindFramebuffer(g.FRAMEBUFFER, shFbo[1]);
        g.viewport(0, 0, vw, vh);
        g.bindTexture(g.TEXTURE_2D, shTex[0]);
        g.uniform2f(ubl.uStep, (blurPx / shW) * (pass ? 0.6 : 1), 0);
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.bindFramebuffer(g.FRAMEBUFFER, shFbo[0]);
        g.bindTexture(g.TEXTURE_2D, shTex[1]);
        g.uniform2f(ubl.uStep, 0, (blurPx / shH) * (pass ? 0.6 : 1));
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
      g.useProgram(prog);
    }
    // 2. scene
    g.bindFramebuffer(g.FRAMEBUFFER, msFbo);
    g.viewport(0, 0, drawW, drawH);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    if (haveShadow) {
      g.useProgram(shadeProg);
      g.uniform1i(ush.uTex, 0);
      g.uniform1f(ush.uStrength, shadowK);
      g.uniform2f(ush.uScale, shScaleX, shScaleY);
      g.bindTexture(g.TEXTURE_2D, shTex[0]);
      g.bindVertexArray(null);
      // the shadow target holds a corner of drawW × drawH at a quarter: sample that corner
      g.drawArrays(g.TRIANGLES, 0, 3);
      g.useProgram(prog);
    }
    g.uniform1f(uni.uShadowPass, 0);
    g.uniform3f(uni.uShadow, 0, 0, 0);
    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
    for (const s of order) drawSheet(s, ghost, 1, false, texOf(s));
    if (selSheet || (info && sel !== null)) {
      g.clear(g.DEPTH_BUFFER_BIT);
      if (selSheet) drawSheet(selSheet, 0, 1, false, texOf(selSheet));
      if (info && sel !== null && infoAlpha > 0) {
        g.depthMask(false);
        drawSheet(info, 0, infoAlpha, false, texOf(info));
        g.depthMask(true);
      }
    }
    g.bindVertexArray(null);
    g.disable(g.DEPTH_TEST);
    // present
    // a multisampled blit cannot scale: a lower ladder level resolves 1:1, then scales up
    g.bindFramebuffer(g.READ_FRAMEBUFFER, msFbo);
    if (drawW === bufW && drawH === bufH) {
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, null);
      g.blitFramebuffer(
        0,
        0,
        bufW,
        bufH,
        0,
        0,
        bufW,
        bufH,
        g.COLOR_BUFFER_BIT,
        g.NEAREST,
      );
    } else {
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, rsFbo);
      g.blitFramebuffer(
        0,
        0,
        drawW,
        drawH,
        0,
        0,
        drawW,
        drawH,
        g.COLOR_BUFFER_BIT,
        g.NEAREST,
      );
      g.bindFramebuffer(g.READ_FRAMEBUFFER, rsFbo);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, null);
      g.blitFramebuffer(
        0,
        0,
        drawW,
        drawH,
        0,
        0,
        bufW,
        bufH,
        g.COLOR_BUFFER_BIT,
        g.LINEAR,
      );
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    if (query && timerExt) {
      g.endQuery(timerExt.TIME_ELAPSED_EXT);
      queries.push({ q: query, level });
    }

    if (
      !readyNotified &&
      order.some((sheet) => arts.get(mod(sheet.id, n))?.loaded)
    ) {
      readyNotified = true;
      errorNotified = false;
      L.onReady?.();
    }

    // prebake the info sheet for the centre poster while idle
    // No paper info sheet is baked in garment mode.

    // ---- keep going only while something moves ----
    let moving =
      inMotion || pending || (!reduced && L.autoScroll !== 0 && !focused);
    if (!moving && pIn && clock - pLastMove < 0.3) moving = true;
    if (!moving && resScale < 1) needDraw = true;
    if (moving || needDraw) raf = requestAnimationFrame(frame);
    else watchZoom(true);
  }
  const cavScratch = new Float32Array(RP);
  let lastInfoTex: WebGLTexture | null = null;
  function frameMotion(s: Sheet, dt: number) {
    const M = s.model;
    const ox = M[12],
      oy = M[13],
      oz = M[14];
    if (!Number.isFinite(s.ox) || dt <= 0) {
      s.ox = ox;
      s.oy = oy;
      s.oz = oz;
      s.ovx = s.ovy = s.ovz = 0;
      s.vx = s.vy = s.vz = s.ax = s.ay = s.az = 0;
      return;
    }
    const vx = (ox - s.ox) / dt,
      vy = (oy - s.oy) / dt,
      vz = (oz - s.oz) / dt;
    const ax = (vx - s.ovx) / dt,
      ay = (vy - s.ovy) / dt,
      az = (vz - s.ovz) / dt;
    s.ox = ox;
    s.oy = oy;
    s.oz = oz;
    s.ovx = vx;
    s.ovy = vy;
    s.ovz = vz;
    // into the sheet's own axes, in card heights
    const k = 1 / (M[0] * M[0] + M[1] * M[1] + M[2] * M[2]);
    const toL = (x: number, y: number, z: number, c: number) =>
      (x * M[c] + y * M[c + 1] + z * M[c + 2]) * k;
    s.vx = toL(vx, vy, vz, 0);
    s.vy = toL(vx, vy, vz, 4);
    s.vz = toL(vx, vy, vz, 8);
    const lim = 60;
    s.ax = clamp(toL(ax, ay, az, 0), -lim, lim);
    s.ay = clamp(toL(ax, ay, az, 4), -lim, lim);
    s.az = clamp(toL(ax, ay, az, 8), -lim, lim);
  }

  // no WebGL: the Background stands alone
  wake();

  return () => {
    disposed = true;
    sleep();
    watchZoom(false);
    if (openCtl) openCtl.stop();
    ro.disconnect();
    io && io.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    reduceMotion?.removeEventListener("change", onReduced);
    if (document.fonts)
      document.fonts.removeEventListener("loadingdone", onFontsDone);
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("focusout", onBlur);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerdown", onDown);
    root.removeEventListener("pointerup", onUp);
    root.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("pointercancel", onCancel);
    root.removeEventListener("wheel", onWheel);
    root.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", onScroll, {
      capture: true,
    } as EventListenerOptions);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    wakeRef.current = () => {};
    const g = gl;
    if (g && !g.isContextLost()) {
      for (const a of arts.values()) a.tex && g.deleteTexture(a.tex);
      for (const a of infoArts.values()) a.tex && g.deleteTexture(a.tex);
      for (const s of [...sheets.values(), ...pool, ...(info ? [info] : [])]) {
        s.vbo && g.deleteBuffer(s.vbo);
        s.vao && g.deleteVertexArray(s.vao);
      }
      restVbo && g.deleteBuffer(restVbo);
      restVao && g.deleteVertexArray(restVao);
      uvBuf && g.deleteBuffer(uvBuf);
      idxBuf && g.deleteBuffer(idxBuf);
      fallbackTex && g.deleteTexture(fallbackTex);
      for (const t of shTex) t && g.deleteTexture(t);
      for (const f of shFbo) f && g.deleteFramebuffer(f);
      msFbo && g.deleteFramebuffer(msFbo);
      msColor && g.deleteRenderbuffer(msColor);
      msDepth && g.deleteRenderbuffer(msDepth);
      rsFbo && g.deleteFramebuffer(rsFbo);
      rsColor && g.deleteRenderbuffer(rsColor);
      prog && g.deleteProgram(prog);
      blurProg && g.deleteProgram(blurProg);
      shadeProg && g.deleteProgram(shadeProg);
    }
  };
}
