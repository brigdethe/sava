import { Check, ShoppingBag } from "lucide-react";
// Adapted from SevenDesign’s Scoop template for Framer.
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { outfitHeroProps } from "../data/hero.js";
import { addToBag, readBag } from "./Bag.jsx";
import { createOutfitScheduler } from "../lib/outfitScheduler.js";
import { responsiveImage } from "../lib/imageAssets.js";
const srcOf = (img) =>
  typeof img === "string"
    ? img
    : img && typeof img === "object"
      ? img.src || ""
      : "";
const ROWS = ["tops", "bottoms", "shoes"];
const DEFAULT_FLAVOURS = [
  { name: "Pistachio", color: "#D5E5BE" },
  { name: "Strawberry", color: "#F6C9CF" },
  { name: "Lemon", color: "#F5E7A6" },
  { name: "Blueberry", color: "#C9D2F2" },
  { name: "Peach", color: "#F7D2B8" },
];
/* ------------------------------------------------------------------ helpers */ const clamp =
  (v, a, b) => Math.min(b, Math.max(a, v));
const easeOutBack = (t, s = 0.9) => {
  const c3 = s + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const wrapD = (d, n) => {
  // wrap distance into [-n/2, n/2)
  let x = ((d % n) + n) % n;
  if (x >= n / 2) x -= n;
  return x;
};
function hexToRgb(c) {
  const m = /rgba?\(([^)]+)\)/.exec(c || "");
  if (m) {
    const [r, g, b] = m[1].split(",").map((x) => parseFloat(x));
    return [r, g, b];
  }
  let h = (c || "#ffffff").replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((x) => x + x)
      .join("");
  const n = parseInt(h.slice(0, 6), 16);
  if (isNaN(n)) return [240, 236, 228];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const shade = (c, k) => {
  const [r, g, b] = hexToRgb(c);
  const f = (v) => Math.round(clamp(v * (1 - k), 0, 255));
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
};
const fontCss = (f, fallback, weight) => {
  const fam =
    typeof f === "string" && f.trim()
      ? f.trim()
      : f && typeof f === "object" && f.fontFamily
        ? f.fontFamily
        : fallback;
  const css = { fontFamily: '"' + fam.replace(/"/g, "") + '", ' + fallback };
  if (weight) css.fontWeight = weight;
  return css;
};
/** Geometry for one row, in px, for a given container size. */ function rowGeometry(
  row,
  W,
  H,
  p,
) {
  const narrow = W < 810;
  const mobileScale = narrow && !p.footerMode ? 0.84 : 1;
  const top = Math.max(
    H * clamp(p.topInset ?? 0.1, 0, 0.4),
    narrow ? (p.topSpaceMobile ?? 92) : (p.topSpace ?? 112),
  );
  const bottom = p.showBar === false ? H * 0.04 : p.footerMode ? 136 : narrow ? 132 : 112;
  const available = Math.max(120, H - top - bottom);
  const U = Math.min(available, available * clamp(p.lookScale ?? 1, 0.5, 1.3) * mobileScale);
  const y0 = top + (H - top - bottom - U) / 2;
  const s = clamp(p.spacing ?? 1, 0.6, 1.8);
  if (row === "tops") {
    const h = U * (p.footerMode ? 0.46 : 0.42);
    const w = Math.min(h * 0.92, W * (narrow ? (p.footerMode ? 0.58 : 0.46 * mobileScale) : 0.3));
    return {
      cy: y0 + h / 2,
      w,
      h,
      step: w * (narrow ? 1.02 / mobileScale : 1.18) * s,
      align: "bottom",
    };
  }
  if (row === "bottoms") {
    const h = U * (p.footerMode ? 0.54 : 0.47);
    const w = Math.min(h * 0.7, W * (narrow ? (p.footerMode ? 0.48 : 0.36 * mobileScale) : 0.26));
    return {
      cy: y0 + U * (p.footerMode ? 0.43 : 0.385) + h / 2,
      w,
      h,
      step: w * (narrow ? 1.16 / mobileScale : 1.4) * s,
      align: "top",
    };
  }
  const h = U * 0.13;
  const w = Math.min(h * 2.4, W * (narrow ? 0.44 * mobileScale : 0.2));
  return {
    cy: y0 + U * 0.855 + h / 2,
    w,
    h,
    step: w * (narrow ? 0.9 / mobileScale : 1.08) * s,
    align: "center",
  };
}
/** Visual transform for an item at distance d from the centre slot. */ function itemPose(
  d,
  g,
  p,
  vel,
) {
  const a = 0.34 * clamp(p.curve ?? 1, 0, 2.5) + 1e-4;
  const th = d * a;
  const R = g.step / a;
  const vis = Math.abs(th) < 1.45;
  const x = R * Math.sin(clamp(th, -1.5, 1.5));
  const z = R * (Math.cos(clamp(th, -1.5, 1.5)) - 1);
  const persp = R * 2.6 + 400;
  const sc = persp / (persp - z);
  const ad = Math.abs(d);
  const scale = sc * (p.footerMode
    ? (ad < 1 ? 1 - 0.16 * ad : Math.max(0, 0.84 - 0.06 * (ad - 1)))
    : (ad < 1 ? 1 - 0.3 * ad : 0.7 - 0.06 * (ad - 1)));
  const op = vis
    ? clamp(1.25 - ad * 0.22, 0, 1) * clamp((1.45 - Math.abs(th)) / 0.25, 0, 1)
    : 0;
  const rot = -th * 22;
  return { x, scale, op, rot, z: Math.round(100 - ad * 10) };
}
/* ---------------------------------------------------------------- component */ export default function OutfitHero(
  overrides,
) {
  const props = { ...outfitHeroProps, ...overrides };
  const {
    tops = [],
    bottoms = [],
    shoes = [],
    flavours = DEFAULT_FLAVOURS,
    showFlavourName = true,
    textColor = "#17140F",
    accent = "#17140F",
    accentText = "#FBF8F2",
    currency = "₵",
    shuffleLabel = "Shuffle",
    hint = "Drag any row to restyle",
    totalLabel = "The look",
    ctaLabel = "Add outfit",
    ctaLink = "",
    showBar = true,
    showTags = true,
    showGender = true,
    womenLabel = "Women",
    menLabel = "Men",
    style,
  } = props;
  const isStatic = typeof window === "undefined";
  const [outfitAdded, setOutfitAdded] = useState(false);
  const [outfitNotice, setOutfitNotice] = useState("");
  const outfitConfirmTimer = useRef(null);
  const outfitAddCount = useRef(0);
  useEffect(() => () => clearTimeout(outfitConfirmTimer.current), []);
  const [gender, setGender] = useState(
    props.genderDefault === "men" ? "men" : "women",
  );
  useEffect(() => {
    const chooseAudience = event => {
      if (event.detail === "men" || event.detail === "women") setGender(event.detail);
    };
    window.addEventListener("sava-outfit-audience", chooseAudience);
    return () => window.removeEventListener("sava-outfit-audience", chooseAudience);
  }, []);
  useEffect(()=>{window.dispatchEvent(new CustomEvent('sava-outfit-gender',{detail:gender}));},[gender]);
  const genderRef = useRef(gender);
  genderRef.current = gender;
  const fitOk = (x) =>
    !showGender || !x.fit || x.fit === "any" || x.fit === gender;
  const lists = useMemo(
    () => ({
      tops: [...(props.pathCropSlot && gender === "women" ? [{id:"path-crop",name:"Turquoise Crop Top",price:99,fit:"women",pathCrop:true,image:"data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="}] : []), ...(tops || []).filter((x) => x && srcOf(x.image) && fitOk(x))],
      bottoms: (bottoms || [])
        .filter((x) => x && srcOf(x.image) && fitOk(x))
        .sort((a, b) => Number(b.defaultFor === gender) - Number(a.defaultFor === gender)),
      shoes: (shoes || []).filter((x) => x && srcOf(x.image) && fitOk(x)),
    }),
    [tops, bottoms, shoes, gender, showGender, props.pathCropSlot],
  );
  const flavs = (
    flavours && flavours.length ? flavours : DEFAULT_FLAVOURS
  ).filter(Boolean);
  const wrapRef = useRef(null), moneyCursorRef = useRef(null);
  const itemRefs = useRef({ tops: [], bottoms: [], shoes: [] });
  const tagRefs = useRef({ tops: null, bottoms: null, shoes: null });
  const propsRef = useRef(props);
  propsRef.current = props;
  const listsRef = useRef(lists);
  listsRef.current = lists;
  const [size, setSize] = useState({ w: 1200, h: 800 });
  const [sel, setSel] = useState({ tops: 0, bottoms: 0, shoes: 0 });
  const [settled, setSettled] = useState({
    tops: !props.intro,
    bottoms: !props.intro,
    shoes: !props.intro,
  });
  const [flav, setFlav] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const flavRef = useRef(0);
  flavRef.current = flav; // mutable reel state
  const st = useRef(
    ROWS.reduce((acc, r) => {
      acc[r] = {
        off: 0,
        vel: 0,
        drag: false,
        lastX: 0,
        lastT: 0,
        moved: 0,
        tw: null,
        spring: null,
      };
      return acc;
    }, {}),
  );
  const lastInteract = useRef(0);
  const api = useRef({ shuffle: () => {}, go: () => {} });
  useEffect(() => {
    const el=wrapRef.current,tag=moneyCursorRef.current;
    if(!el||!tag)return;
    const fine=matchMedia('(min-width:810px) and (hover:hover) and (pointer:fine)');
    let frame=0,point=null,position=null,lastTime=0,angle=-5;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    const hide=()=>{point=null;position=null;lastTime=0;tag.style.opacity='0';el.classList.remove('outfit-cursor-active');cancelAnimationFrame(frame);frame=0;};
    const paint=(time)=>{
      frame=0;if(!point||!fine.matches)return;
      const box=el.getBoundingClientRect(),x=point.x-box.left,y=point.y-box.top;
      if(x<0||y<0||x>box.width||y>box.height){hide();return;}
      const hit=document.elementFromPoint(point.x,point.y)?.closest('[data-row]');
      let row=hit?.dataset.row;
      if(!row)row=ROWS.filter(r=>listsRef.current[r].length).reduce((best,r)=>Math.abs(rowGeometry(r,box.width,box.height,propsRef.current).cy-y)<Math.abs(rowGeometry(best,box.width,box.height,propsRef.current).cy-y)?r:best,'tops');
      const items=listsRef.current[row]||[];
      const index=hit?.dataset.idx!==undefined?Number(hit.dataset.idx):((Math.round(st.current[row]?.off||0)%items.length)+items.length)%items.length;
      tag.textContent=`${propsRef.current.currency||'\u20b5'}${Number(items[index]?.price||0).toLocaleString()}`;
      const targetX=Math.max(2,Math.min(box.width-tag.offsetWidth-2,x+24));
      const targetY=Math.max(2,Math.min(box.height-tag.offsetHeight-2,y+10));
      if(!position)position={x:targetX,y:targetY};
      const dt=lastTime?Math.min(50,time-lastTime):16.67;lastTime=time;
      const follow=reduced.matches?1:1-Math.exp(-dt/95);
      const lagX=targetX-position.x,lagY=targetY-position.y;
      position.x+=lagX*follow;position.y+=lagY*follow;
      const targetAngle=reduced.matches?-5:-5+Math.max(-16,Math.min(16,lagX*.19));
      angle+=(targetAngle-angle)*(reduced.matches?1:1-Math.exp(-dt/110));
      tag.style.transform=`translate3d(${position.x}px,${position.y}px,0) rotate(${angle}deg)`;
      if(Math.abs(targetX-position.x)+Math.abs(targetY-position.y)>.15||Math.abs(angle+5)>.1)frame=requestAnimationFrame(paint);
      tag.style.opacity='1';el.classList.add('outfit-cursor-active');
    };
    const move=e=>{if(!fine.matches||e.pointerType==='touch')return;const box=el.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom){if(point)hide();return;}point={x:e.clientX,y:e.clientY};if(!frame)frame=requestAnimationFrame(paint);};
    const scroll=()=>{if(point&&!frame)frame=requestAnimationFrame(paint);};
    // Track viewport coordinates, not enter/leave events from moving garment layers.
    // Changing the hit-tested item updates the price without resetting the follower.
    window.addEventListener('pointermove',move,{passive:true,capture:true});
    document.documentElement.addEventListener('pointerleave',hide);
    window.addEventListener('blur',hide);
    window.addEventListener('scroll',scroll,{passive:true});fine.addEventListener('change',hide);
    return()=>{hide();window.removeEventListener('pointermove',move,true);document.documentElement.removeEventListener('pointerleave',hide);window.removeEventListener('blur',hide);window.removeEventListener('scroll',scroll);fine.removeEventListener('change',hide);};
  },[]);
  /* ---------- measure */ useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: Math.max(1, r.width), h: Math.max(1, r.height) });
    });
    ro.observe(el);
    const r = el.getBoundingClientRect();
    setSize({ w: Math.max(1, r.width), h: Math.max(1, r.height) });
    return () => ro.disconnect();
  }, []);
  /* ---------- animation loop */ useEffect(() => {
    if (isStatic) return;
    const el = wrapRef.current;
    if (!el) return;
    let visible = true;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const S = st.current;
    const startTween = (r, to, dur, back, delay = 0) => {
      const s = S[r];
      s.spring = null;
      s.tw = { from: s.off, to, t0: performance.now() + delay, dur, back };
      scheduler.wake();
    };
    const nearest = (r) => Math.round(S[r].off); // keep every look one fit: women's pieces with women's, men's with men's
    const fitOf = (r, i) => {
      const L = listsRef.current[r];
      const n = L.length;
      if (!n) return "any";
      const it = L[((i % n) + n) % n];
      return (it && it.fit) || "any";
    };
    const ok = (a, b) => a === "any" || b === "any" || a === b;
    const idxOf = (r) => {
      const n = listsRef.current[r].length || 1;
      return ((Math.round(S[r].off) % n) + n) % n;
    };
    const fixOthers = (anchor) => {
      let g = fitOf(anchor, idxOf(anchor));
      if (g === "any") {
        for (const r of ROWS) {
          if (r === anchor) continue;
          const v = fitOf(r, idxOf(r));
          if (v !== "any") {
            g = v;
            break;
          }
        }
      }
      if (g === "any") return;
      ROWS.forEach((r, k) => {
        if (r === anchor) return;
        const n = listsRef.current[r].length;
        if (!n || ok(fitOf(r, idxOf(r)), g)) return;
        let bd = 1e9;
        for (let i = 0; i < n; i++) {
          if (!ok(fitOf(r, i), g)) continue;
          const d = Math.round(wrapD(i - S[r].off, n));
          if (Math.abs(d) < Math.abs(bd)) bd = d;
        }
        if (bd === 1e9) return;
        startTween(
          r,
          Math.round(S[r].off) + bd,
          reduce ? 1 : 750 + Math.abs(bd) * 90,
          false,
          160 + k * 110,
        );
        setSettled((x) => ({ ...x, [r]: false }));
      });
    };
    api.current.go = (r, d) => {
      if (!listsRef.current[r].length) return;
      lastInteract.current = performance.now();
      S[r].user = true;
      startTween(r, nearest(r) + d, reduce ? 1 : 650 + Math.abs(d) * 90, false);
      setSettled((x) => ({ ...x, [r]: false }));
    };
    api.current.shuffle = (fromIntro = false, now = false) => {
      const dirs = { tops: 1, bottoms: -1, shoes: 1 }; // pick one fit for the whole look, then a matching piece on every row
      const fits = Array.from(
        new Set(
          ROWS.flatMap((r) =>
            listsRef.current[r].map((x) => (x && x.fit) || "any"),
          ),
        ),
      ).filter((x) => x !== "any");
      const g =
        propsRef.current.showGender !== false
          ? genderRef.current
          : fits.length
            ? fits[Math.floor(Math.random() * fits.length)]
            : "any";
      ROWS.forEach((r, i) => {
        const n = listsRef.current[r].length;
        if (!n) return;
        const cur = idxOf(r);
        const cands = [];
        for (let k = 0; k < n; k++)
          if (ok(fitOf(r, k), g) && (k !== cur || n === 1)) cands.push(k);
        const t = cands.length
          ? cands[Math.floor(Math.random() * cands.length)]
          : cur;
        const dir = dirs[r];
        const dist =
          dir > 0 ? (((t - cur) % n) + n) % n : (((cur - t) % n) + n) % n;
        const turns = fromIntro ? 0 : Math.max(1, Math.ceil(6 / n)) * n;
        const to = nearest(r) + dir * (turns + dist);
        if (fromIntro) S[r].off = to - dirs[r] * (Math.max(8, n) + 3);
        startTween(
          r,
          to,
          reduce ? 1 : 1500 + i * 260,
          true,
          reduce
            ? 0
            : i * 140 +
                (fromIntro && !now
                  ? Math.max(0, propsRef.current.introDelay ?? 0) * 1e3
                  : 0),
        );
      });
      if (!fromIntro) {
        lastInteract.current = performance.now();
        setFlav((f) => (f + 1) % Math.max(1, flavs.length));
      }
      setSpinning(true);
      setSettled({ tops: false, bottoms: false, shoes: false });
    };
    let prevSel = { tops: -1, bottoms: -1, shoes: -1 };
    let prevSettled = { tops: false, bottoms: false, shoes: false };
    const rowMoving = s => s.drag || !!s.tw || s.spring !== null;
    const pending = () => ROWS.some(r => listsRef.current[r].length && rowMoving(S[r]));
    const autoShuffleAt = () => {
      const interval = (propsRef.current.autoShuffle ?? 0) * 1000;
      return interval > 0 && Number.isFinite(interval) && !reduce &&
        ROWS.some(r => listsRef.current[r].length) ? lastInteract.current + interval : null;
    };
    const frame = (now, dt) => {
      const p = propsRef.current;
      const L = listsRef.current;
      const rect = el.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      const cx = W / 2;
      const nextSel = { ...prevSel };
      const nextSettled = { ...prevSettled };
      for (const r of ROWS) {
        const s = S[r];
        const n = L[r].length;
        if (!n) continue;
        const prevOff = s.off;
        if (s.tw) {
          const t = (now - s.tw.t0) / s.tw.dur;
          if (t >= 0) {
            const k = clamp(t, 0, 1);
            const e = s.tw.back ? easeOutBack(k, 0.7) : easeOutCubic(k);
            s.off = s.tw.from + (s.tw.to - s.tw.from) * e;
            if (t >= 1) {
              s.off = s.tw.to;
              s.tw = null;
            }
          }
        } else if (s.spring !== null && !s.drag) {
          const k = 90;
          const c = 17;
          const a = -k * (s.off - s.spring) - c * s.vel;
          s.vel += a * dt;
          s.off += s.vel * dt;
          if (Math.abs(s.off - s.spring) < 0.001 && Math.abs(s.vel) < 0.01) {
            s.off = s.spring;
            s.vel = 0;
            s.spring = null;
          }
        }
        const v = s.drag ? s.vel : (s.off - prevOff) / Math.max(dt, 0.001);
        if (!s.drag && !s.tw && s.spring === null) s.vel = 0;
        const cur = ((Math.round(s.off) % n) + n) % n;
        nextSel[r] = cur;
        nextSettled[r] = !rowMoving(s);
        const g = rowGeometry(r, W, H, p);
        const refs = itemRefs.current[r];
        for (let i = 0; i < n; i++) {
          const node = refs[i];
          if (!node) continue;
          const d = wrapD(i - s.off, n);
          const pose = itemPose(d, g, p, v);
          if (pose.op <= 0.001) {
            if (node.style.visibility !== "hidden")
              node.style.visibility = "hidden";
            continue;
          }
          node.style.visibility = "visible";
          node.style.width = g.w + "px";
          node.style.height = g.h + "px";
          node.style.transform = `translate3d(${(cx + pose.x - g.w / 2).toFixed(2)}px, ${(g.cy - g.h / 2).toFixed(2)}px, 0) perspective(900px) rotateY(${pose.rot.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
          node.style.opacity = pose.op.toFixed(3);
          if (node.classList.contains("outfit-path-slot")) {
            // Share the carousel pose so the incoming canvas matches its slot
            // even when the user has already selected a different garment.
            node.dataset.cropScale = String(pose.scale);
            node.dataset.cropYaw = String(pose.rot);
            node.dataset.cropX = String(cx + pose.x);
            node.dataset.cropY = String(g.cy);
          }
          node.style.zIndex = String(
            r === "tops" ? pose.z + 200 : r === "shoes" ? pose.z + 100 : pose.z,
          );
        }
        const tag = tagRefs.current[r];
        if (tag) {
          const narrow = W < 810;
          const tw = tag.offsetWidth || 160;
          const tx = Math.min(
            narrow ? cx + g.w * 0.38 + 4 : cx + g.w * 0.52 + 14,
            W - tw - 12,
          );
          const ty =
            r === "tops"
              ? g.cy - g.h * 0.12
              : r === "bottoms"
                ? g.cy - g.h * 0.12
                : g.cy - 6;
          if (narrow) {
            tag.style.left = "0px";
            tag.style.right = "auto";
            tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
          } else {
            tag.style.left = "0px";
            tag.style.right = "auto";
            tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
          }
        }
      }
      for (const r of ROWS) {
        if (nextSettled[r] && !prevSettled[r] && S[r].user) {
          S[r].user = false;
          fixOthers(r);
        }
      }
      for (const r of ROWS) {
        if (L[r].length && rowMoving(S[r])) nextSettled[r] = false;
      }
      let changed = false;
      for (const r of ROWS)
        if (nextSel[r] !== prevSel[r] || nextSettled[r] !== prevSettled[r])
          changed = true;
      if (changed) {
        const allSettled = ROWS.every((r) => nextSettled[r] || !L[r].length);
        prevSel = nextSel;
        prevSettled = nextSettled;
        setSel(nextSel);
        setSettled(nextSettled);
        if (allSettled) setSpinning(false);
      }
      const due = autoShuffleAt();
      if (due !== null && now >= due && !pending()) api.current.shuffle(false);
      // Fitting or shuffling can create a tween after the row's pose was painted.
      return pending();
    };
    const scheduler = createOutfitScheduler({ draw: frame, autoShuffleAt });
    const refreshVisibility = () => scheduler.setActive(visible && !document.hidden);
    refreshVisibility();
    api.current.kick = scheduler.wake;

    const onDown = (e) => {
      const target = e.target.closest("[data-row]");
      if (!target) return;
      const r = target.dataset.row;
      const s = S[r];
      if (!listsRef.current[r].length) return;
      s.drag = true;
      s.tw = null;
      s.spring = null;
      s.lastX = e.clientX;
      s.lastT = performance.now();
      s.vel = 0;
      s.moved = 0;
      s.pid = e.pointerId;
      s.downTarget = e.target;
      lastInteract.current = performance.now();
      setSettled((x) => ({ ...x, [r]: false }));
      scheduler.wake();
    };
    const onMove = (e) => {
      for (const r of ROWS) {
        const s = S[r];
        if (!s.drag || s.pid !== e.pointerId) continue;
        const g = rowGeometry(
          r,
          el.clientWidth,
          el.clientHeight,
          propsRef.current,
        );
        const dx = e.clientX - s.lastX;
        const t = performance.now();
        const dtt = Math.max(1, t - s.lastT) / 1e3;
        s.lastX = e.clientX;
        s.lastT = t;
        s.moved += Math.abs(dx);
        const dOff = -dx / g.step;
        s.off += dOff;
        s.vel = s.vel * 0.6 + (dOff / dtt) * 0.4;
        scheduler.wake();
        if (s.moved > 6) e.preventDefault();
      }
    };
    const onUp = (e) => {
      for (const r of ROWS) {
        const s = S[r];
        if (!s.drag || s.pid !== e.pointerId) continue;
        s.drag = false;
        s.user = true;
        lastInteract.current = performance.now();
        if (s.moved < 6) {
          // treat as click: go to the clicked piece
          const it = s.downTarget?.closest?.("[data-idx]");
          const n = listsRef.current[r].length;
          if (it && n) {
            const idx = parseInt(it.dataset.idx || "0", 10);
            const d = Math.round(wrapD(idx - s.off, n));
            if (d !== 0) {
              api.current.go(r, d);
              continue;
            }
          }
        }
        const proj = s.off + clamp(s.vel, -30, 30) * 0.22;
        s.spring = Math.round(proj);
        scheduler.wake();
      }
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    const io = new IntersectionObserver((ents) => {
      visible = ents[0]?.isIntersecting ?? true;
      refreshVisibility();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", refreshVisibility);
    lastInteract.current =
      performance.now() + Math.max(0, propsRef.current.introDelay ?? 0) * 1e3;
    if (propsRef.current.intro !== false && !reduce) api.current.shuffle(true);
    scheduler.wake();
    return () => {
      scheduler.dispose();
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      io.disconnect();
      document.removeEventListener("visibilitychange", refreshVisibility);
    };
  }, [isStatic]);
  // Tag width can change after font loading or a new price commits.
  useEffect(() => {
    if (isStatic || !showTags) return;
    const tags = new ResizeObserver(() => api.current.kick?.());
    for (const tag of Object.values(tagRefs.current)) if (tag) tags.observe(tag);
    return () => tags.disconnect();
  }, [isStatic, showTags]);
  useEffect(() => {
    api.current.kick?.();
  }, [lists, size, showBar, showTags, props.topInset, props.topSpace, props.topSpaceMobile,
    props.lookScale, props.spacing, props.curve, props.footerMode, props.autoShuffle]);
  const addLook = (e) => {
    if ((props.ctaAction || "bag") !== "bag" || isStatic) return;
    e.preventDefault();
    const selectedItems = ROWS.flatMap((r) => {
        const item = lists[r][sel[r]];
        return item
          ? [
              {
                name: item.name || "",
                price: typeof item.price === "number" ? item.price : 0,
                image: srcOf(item.image),
                size: "",
              },
            ]
          : [];
      });
    const beforeCount = readBag().reduce((sum, item) => sum + item.qty, 0);
    addToBag(
      selectedItems,
      true,
      e.currentTarget,
    );
    clearTimeout(outfitConfirmTimer.current);
    const afterCount = readBag().reduce((sum, item) => sum + item.qty, 0);
    if (!selectedItems.length || afterCount - beforeCount !== selectedItems.length) {
      setOutfitAdded(false);
      setOutfitNotice("Your outfit could not be saved. Please try again.");
      return;
    }
    outfitAddCount.current += 1;
    setOutfitAdded(true);
    setOutfitNotice(outfitAddCount.current === 1
      ? "Outfit added to your bag."
      : `Outfit added to your bag. ${outfitAddCount.current} outfits added.`);
    outfitConfirmTimer.current = setTimeout(() => setOutfitAdded(false), 1800);
  }; // switching Women / Men spins every row in again with the new pieces
  const firstGender = useRef(gender);
  useEffect(() => {
    if (firstGender.current === gender) return;
    firstGender.current = gender;
    if (isStatic) return;
    lastInteract.current = performance.now();
    api.current.shuffle(true, true);
    api.current.kick?.();
  }, [gender]);
  const onShuffle = () => {
    api.current.shuffle(false);
    api.current.kick?.();
  };
  /* ---------- derived */ const fl =
    flavs[flav % flavs.length] || DEFAULT_FLAVOURS[0];
  const bg = props.backgroundColor || "#def7c5";
  const total = ROWS.reduce((sum, r) => {
    const it = lists[r][sel[r]];
    return sum + (it && typeof it.price === "number" ? it.price : 0);
  }, 0);
  const fmt = (v) => {
    try {
      return (
        currency +
        new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(v)
      );
    } catch {
      return currency + v;
    }
  };
  const uiFont = fontCss(props.uiFont, "Satoshi, sans-serif");
  const flFont = fontCss(
    props.flavourFont,
    "Satoshi, sans-serif",
    props.flavourWeight ?? 600,
  );
  const narrow = size.w < 810;
  const allSettled = ROWS.every((r) => settled[r] || !lists[r].length);
  const base = {
    position: "relative",
    width: "100%",
    height: "100%",
    overflow: "hidden",
    background: bg,
    transition: "background-color 1.4s cubic-bezier(0.22, 1, 0.36, 1)",
    color: textColor,
    userSelect: "none",
    WebkitUserSelect: "none",
    touchAction: "pan-y",
    ...uiFont,
    ...style,
  };
  /* ---------- static (canvas) placement */ const staticPose = (r, i) => {
    const n = lists[r].length;
    const g = rowGeometry(r, size.w, size.h, props);
    const d = wrapD(i, n);
    const pose = itemPose(d, g, props, 0);
    return {
      visibility: pose.op > 0.001 ? "visible" : "hidden",
      width: g.w,
      height: g.h,
      transform: `translate3d(${size.w / 2 + pose.x - g.w / 2}px, ${g.cy - g.h / 2}px, 0) perspective(900px) rotateY(${pose.rot}deg) scale(${pose.scale})`,
      opacity: pose.op,
      zIndex:
        r === "tops" ? pose.z + 200 : r === "shoes" ? pose.z + 100 : pose.z,
    };
  };
  const empty =
    !lists.tops.length && !lists.bottoms.length && !lists.shoes.length;
  return /*#__PURE__*/ _jsxs("div", {
    ref: wrapRef,
    "data-audience":gender,
    style: base,
    children: [
      _jsx("span", {ref:moneyCursorRef,className:"outfit-money-cursor sava-tag","aria-hidden":true}),
      /*#__PURE__*/ _jsx("div", {
        className: "outfit-stage-glow",
        "aria-hidden": true,
        style: {
          position: "absolute",
          left: "50%",
          top: "52%",
          width: narrow ? "120%" : "70%",
          aspectRatio: "1 / 1",
          transform: "translate(-50%, -50%)",
          borderRadius: "50%",
          background: `radial-gradient(closest-side, rgba(255,255,255,0.75), rgba(255,255,255,0) 72%)`,
          pointerEvents: "none",
        },
      }),
      showFlavourName &&
        flavs.map((f, i) =>
          /*#__PURE__*/ _jsx(
            "div",
            {
              "aria-hidden": true,
              style: {
                ...flFont,
                position: "absolute",
                left: "50%",
                width: "max-content",
                top: narrow ? "40%" : "46%",
                transform: `translate(-50%, -50%) scale(${i === flav % flavs.length ? 1 : 1.06})`,
                textAlign: "center",
                whiteSpace: "nowrap",
                fontSize: narrow ? "27vw" : "min(19vw, 30vh)",
                lineHeight: 1,
                letterSpacing: "-0.05em",
                color: "#000000",
                opacity: i === flav % flavs.length ? 0.18 : 0,
                filter: i === flav % flavs.length ? "blur(14px)" : "blur(24px)",
                textShadow: "0 0 24px rgba(0, 0, 0, 0.2)",
                transition:
                  "opacity 1.1s ease, filter 1.1s ease, transform 1.4s cubic-bezier(0.22,1,0.36,1)",
                pointerEvents: "none",
              },
              children: "SavaKlodin",
            },
            i,
          ),
        ),
      ROWS.map((r) => {
        const g = rowGeometry(r, size.w, size.h, props);
        return /*#__PURE__*/ _jsx(
          "div",
          {
            "data-row": r,
            style: {
              position: "absolute",
              left: 0,
              right: 0,
              top: g.cy - g.h / 2,
              height: g.h,
              cursor: "grab",
              zIndex: r === "tops" ? 3 : r === "shoes" ? 2 : 1,
            },
          },
          r,
        );
      }),
      /*#__PURE__*/ _jsx("div", {
        style: { position: "absolute", inset: 0, pointerEvents: "none" },
        children: ROWS.map((r) =>
          lists[r].map((it, i) =>
            /*#__PURE__*/ _jsx(
              "div",
              {
                "data-row": r,
                "data-idx": i,
                className: it.pathCrop ? "outfit-path-slot" : undefined,
                ref: (n) => {
                  itemRefs.current[r][i] = n;
                },
                style: {
                  position: "absolute",
                  left: 0,
                  top: 0,
                  transformOrigin: "50% 50%",
                  willChange: "transform, opacity",
                  pointerEvents: "auto",
                  cursor: "grab",
                  visibility: "hidden",
                  ...(isStatic ? staticPose(r, i) : {}),
                },
                children: it.pathCrop ? null : /*#__PURE__*/ _jsx("img", {
                  // These slots rotate through hidden positions. Keep the much
                  // smaller derivatives available for every shuffle, and size
                  // requests to the measured slot rather than a broad 40vw.
                  ...responsiveImage(it.image, `${Math.ceil(rowGeometry(r, size.w, size.h, props).w)}px`),
                  alt: it.name || "",
                  draggable: false,
                  decoding: "async",
                  style: {
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    objectPosition:
                      r === "tops"
                        ? "50% 100%"
                        : r === "bottoms"
                          ? "50% 0%"
                          : "50% 50%",
                    display: "block",
                    pointerEvents: "none",
                    filter: "drop-shadow(0 18px 22px rgba(40, 30, 20, 0.16))",
                  },
                }),
              },
              r + i,
            ),
          ),
        ),
      }),
      showTags &&
        ROWS.map((r) => {
          const it = lists[r][sel[r]];
          const on = !!it && settled[r] && !isStatic ? true : isStatic && !!it;
          return /*#__PURE__*/ _jsx(
            "div",
            {
              ref: (n) => {
                tagRefs.current[r] = n;
              },
              style: {
                position: "absolute",
                left: 0,
                right: "auto",
                top: 0,
                zIndex: 400,
                pointerEvents: "none",
                transform: isStatic
                  ? (() => {
                      const g = rowGeometry(r, size.w, size.h, props);
                      const tx = Math.min(size.w / 2 + g.w * (narrow ? 0.38 : 0.52) + (narrow ? 4 : 14), size.w - 108);
                      const ty = r === "shoes" ? g.cy - 6 : g.cy - g.h * 0.12;
                      return `translate3d(${tx}px, ${ty}px, 0)`;
                    })()
                  : undefined,
              },
              children: /*#__PURE__*/ _jsxs("div", {
                style: {
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  pointerEvents: on ? "auto" : "none",
                  fontSize: narrow ? 12 : 14,
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                  opacity: on ? 1 : 0,
                  transform: on ? "translateY(0px)" : "translateY(8px)",
                  filter: on ? "blur(0px)" : "blur(6px)",
                  transition: on
                    ? "opacity 0.7s ease 0.15s, transform 0.9s cubic-bezier(0.22,1,0.36,1) 0.15s, filter 0.7s ease 0.15s"
                    : "opacity 0.25s ease, transform 0.25s ease, filter 0.25s ease",
                },
                children: [
                  typeof it?.price === "number" && _jsx("span", { className: "product-price sava-tag", children: fmt(it.price) }),
                ],
              }),
            },
            "tag-" + r,
          );
        }),
      showBar &&
        /*#__PURE__*/ _jsxs("div", {
          style: {
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            zIndex: 500,
            flexWrap: narrow ? "wrap" : "nowrap",
          },
          children: [
                /*#__PURE__*/ _jsxs("button", {
                  type: "button",
                  onClick: onShuffle,
                  "aria-label": shuffleLabel,
                  className: "sava-tag outfit-shuffle",
                  style: {
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    height: narrow ? 46 : 52,
                    padding: narrow ? "0 18px 0 6px" : "0 22px 0 6px",
                    borderRadius: 999,
                    border: "none",
                    background: accent,
                    color: accentText,
                    cursor: "pointer",
                    font: "inherit",
                    fontSize: narrow ? 14 : 15,
                    fontWeight: 600,
                    boxShadow: "0 10px 30px rgba(20,16,10,0.18)",
                  },
                  children: [
                    /*#__PURE__*/ _jsx("span", {
                      style: {
                        width: narrow ? 34 : 40,
                        height: narrow ? 34 : 40,
                        borderRadius: 999,
                        background: bg,
                        color: accent,
                        display: "grid",
                        placeItems: "center",
                        transition:
                          "background-color 1.4s ease, transform 0.9s cubic-bezier(0.22,1,0.36,1)",
                        transform: spinning ? "rotate(180deg)" : "rotate(0deg)",
                      },
                      children: /*#__PURE__*/ _jsxs("svg", {
                        width: "20",
                        height: "20",
                        viewBox: "0 0 24 24",
                        fill: "none",
                        "aria-hidden": true,
                        children: [
                          /*#__PURE__*/ _jsx("rect", {
                            x: "3.5",
                            y: "3.5",
                            width: "17",
                            height: "17",
                            rx: "4.5",
                            stroke: "currentColor",
                            strokeWidth: "1.8",
                          }),
                          /*#__PURE__*/ _jsx("circle", {
                            cx: "8.5",
                            cy: "8.5",
                            r: "1.5",
                            fill: "currentColor",
                          }),
                          /*#__PURE__*/ _jsx("circle", {
                            cx: "15.5",
                            cy: "8.5",
                            r: "1.5",
                            fill: "currentColor",
                          }),
                          /*#__PURE__*/ _jsx("circle", {
                            cx: "12",
                            cy: "12",
                            r: "1.5",
                            fill: "currentColor",
                          }),
                          /*#__PURE__*/ _jsx("circle", {
                            cx: "8.5",
                            cy: "15.5",
                            r: "1.5",
                            fill: "currentColor",
                          }),
                          /*#__PURE__*/ _jsx("circle", {
                            cx: "15.5",
                            cy: "15.5",
                            r: "1.5",
                            fill: "currentColor",
                          }),
                        ],
                      }),
                    }),
                    shuffleLabel,
                  ],
                }),

                showGender &&
                  /*#__PURE__*/ _jsxs("div", {
                    role: "radiogroup",
                    className: "outfit-audience-toggle",
                    "aria-label": "Show looks for",
                    style: {
                      position: "absolute",
                      left: "50%",
                      top: 12,
                      transform: "translateX(-50%)",
                      pointerEvents: "auto",
                      display: "flex",
                      alignItems: "center",
                      height: narrow ? 46 : 52,
                      padding: 5,
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.62)",
                      backdropFilter: "blur(14px)",
                      WebkitBackdropFilter: "blur(14px)",
                      boxShadow:
                        "0 1px 2px rgba(0,0,0,0.06), 0 8px 24px rgba(40,30,20,0.08)",
                    },
                    children: [
                      /*#__PURE__*/ _jsx("span", {
                        "aria-hidden": true,
                        style: {
                          position: "absolute",
                          top: 5,
                          bottom: 5,
                          left: 5,
                          width: "calc(50% - 5px)",
                          borderRadius: 999,
                          background: accent,
                          transform:
                            gender === "men"
                              ? "translateX(100%)"
                              : "translateX(0%)",
                          transition:
                            "transform 0.7s cubic-bezier(0.22,1,0.36,1)",
                        },
                      }),
                      [
                        ["women", womenLabel],
                        ["men", menLabel],
                      ].map(([k, label]) =>
                        /*#__PURE__*/ _jsx(
                          "button",
                          {
                            type: "button",
                            role: "radio",
                            className: "sava-tag",
                            "aria-checked": gender === k,
                            onClick: () => setGender(k),
                            style: {
                              position: "relative",
                              zIndex: 1,
                              flex: "1 1 0",
                              minWidth: narrow ? 66 : 78,
                              height: "100%",
                              padding: "0 14px",
                              border: "none",
                              borderRadius: 999,
                              background: "transparent",
                              color: gender === k ? accentText : textColor,
                              font: "inherit",
                              fontSize: narrow ? 14 : 15,
                              fontWeight: 600,
                              cursor: "pointer",
                              transition: "color 0.5s ease",
                            },
                            children: label,
                          },
                          k,
                        ),
                      ),
                    ],
                  }),

            /*#__PURE__*/ _jsxs("div", {
              className: "outfit-bottom-controls",
              style: {
                position: "absolute",
                left: narrow ? 16 : 32,
                right: narrow ? 16 : "auto",
                bottom: narrow ? 20 : 28,
                pointerEvents: "auto",
                display: "flex", alignItems: "center", gap: 14,
                justifyContent: narrow ? "space-between" : "flex-start",
              },
              children: [
                !narrow &&
                  hint &&
                  !showGender &&
                  /*#__PURE__*/ _jsx("span", {
                    style: { fontSize: 14, opacity: 0.6 },
                    children: hint,
                  }),
              ],
            }),
            /*#__PURE__*/ _jsxs("div", {
              className: "outfit-summary",
              style: {
                position: "absolute",
                left: "50%",
                top: Math.min(
                  rowGeometry(lists.shoes.length ? "shoes" : "bottoms", size.w, size.h, props).cy + rowGeometry(lists.shoes.length ? "shoes" : "bottoms", size.w, size.h, props).h / 2 + 18,
                  size.h - (narrow ? 156 : 112),
                ),
                transform: "translateX(-50%)",
                pointerEvents: "auto",
                whiteSpace: "nowrap",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              },
              children: [
                /*#__PURE__*/ _jsxs("div", {
                  style: {
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    lineHeight: 1.15,
                  },
                  children: [
                    /*#__PURE__*/ _jsx("span", {
                      style: { fontSize: narrow ? 12 : 13, opacity: 0.6 },
                      children: totalLabel,
                    }),
                    /*#__PURE__*/ _jsx("span", {
                      style: {
                        fontSize: narrow ? 18 : 22,
                        fontWeight: 600,
                        fontVariantNumeric: "tabular-nums",
                        opacity: allSettled || isStatic ? 1 : 0.35,
                        transition: "opacity 0.4s ease",
                      },
                      children: fmt(total),
                    }),
                  ],
                }),
                _jsx("button", {
                  type: "button",
                  className: `outfit-add sava-tag${outfitAdded ? " is-added" : ""}`,
                  onClick: addLook,
                  "aria-label": ctaLabel,
                  children: _jsxs("span", {
                    className: "outfit-add-labels",
                    "aria-hidden": true,
                    children: [
                      _jsx("span", { className: "outfit-add-idle", children: ctaLabel }),
                      _jsxs("span", { className: "outfit-add-confirmation", children: [
                        _jsx(Check, { size: 16, strokeWidth: 2, "aria-hidden": true }),
                        "Added",
                      ] }),
                    ],
                  }),
                }),
                _jsx("span", { className: "outfit-add-status", role: "status", "aria-live": "polite", "aria-atomic": true, children: outfitNotice }),
              ],
            }),
          ],
        }),
      empty &&
        /*#__PURE__*/ _jsx("div", {
          style: {
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            fontSize: 14,
            opacity: 0.6,
            textAlign: "center",
            padding: 24,
          },
          children: "Add cut-out images to Tops, Bottoms and Shoes.",
        }),
    ],
  });
}
