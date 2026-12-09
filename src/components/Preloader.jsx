import { responsiveImage } from "../lib/imageAssets.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const srcOf = (img) =>
  typeof img === "string" ? img : img && typeof img === "object" ? img.src || "" : "";
const DEF_COLORS = ["#000000", "#000000"];

// Reel timing, in seconds (scaled by `speed`).
const START_AT = 0.35; // reels start spinning after the windows rise in
const RAMP = 0.45; // time to reach full spin speed
const MIN_SPIN = 1.2; // shortest spin before the letters may land
const MAX_WAIT = 10; // land anyway if the page is still loading (real seconds)
const TOP_SPEED = 16; // tiles per second while spinning
const LAND_STAGGER = 0.18; // delay between each letter landing
const OVERSHOOT = 0.07; // tiles past the letter before settling back
const SETTLE = 0.22; // settle-back duration
const HOLD = 0.55; // pause on the finished word before exiting

const reducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function ScoopIntro(props) {
  const {
    brand = "scoop",
    font = "Satoshi",
    weight = 600,
    images = [],
    colors = DEF_COLORS,
    background = "#ffffff",
    spins = 7,
    speed = 1,
    lockScroll = true,
    style,
    ready,
    onComplete,
  } = props;
  const [landed, setLanded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const exiting = landed && (ready || timedOut);
  const [gone, setGone] = useState(false);
  const strips = useRef([]);
  const readyRef = useRef(ready);
  const onCompleteRef = useRef(onComplete);
  useLayoutEffect(() => {
    readyRef.current = ready;
    onCompleteRef.current = onComplete;
  });

  const k = 1 / Math.max(0.5, Math.min(2, speed || 1));
  const letters = Array.from((brand || "scoop").toLowerCase().slice(0, 8));
  const n = letters.length;
  const pics = (images || [])
    .map((x) => srcOf(x && typeof x === "object" && "image" in x ? x.image : x))
    .filter(Boolean);
  const cols = (colors && colors.length ? colors : DEF_COLORS).filter(Boolean);
  // Each reel loops over `loop` picture tiles. The strip repeats the first
  // picture after them so the wrap is seamless, then ends on the letter.
  const loop = Math.max(2, Math.min(11, Math.round(spins || 7) - 1));
  const stripTiles = loop + 2;
  const letterTile = loop + 1;

  // Spin until the page is ready, then land each reel on its letter.
  useEffect(() => {
    const unit = 100 / stripTiles; // one tile, as % of the strip height
    const place = (i, pos, velocity) => {
      const el = strips.current[i];
      if (!el) return;
      el.style.transform = `translateY(-${(pos * unit).toFixed(4)}%)`;
      el.style.filter = `blur(${Math.min(7, velocity * 0.45).toFixed(2)}px)`;
    };
    const reduce = reducedMotion();
    const reels = letters.map(() => ({ p: 0, v: 0, land: null, done: false }));
    const t0 = performance.now();
    const timeout = setTimeout(() => setTimedOut(true), MAX_WAIT * 1000);
    let last = t0;
    let landAt = null; // when the first letter may start landing
    let doneAt = null; // when the last letter settled
    let frame;

    if (reduce) reels.forEach((r, i) => ((r.done = true), place(i, letterTile, 0)));

    const step = (now) => {
      const real = (now - t0) / 1000;
      const t = real / k;
      const dt = Math.min(0.05, (now - last) / 1000 / k);
      last = now;

      if (landAt === null) {
        const spun = t - START_AT;
        if ((readyRef.current && (reduce || spun >= MIN_SPIN)) || real >= MAX_WAIT) landAt = t;
      }

      reels.forEach((r, i) => {
        if (r.done || t < START_AT) return;
        if (r.land) {
          const { start, from, distance, duration } = r.land;
          const s = (t - start) / duration;
          if (s < 1) {
            // Ease-out that starts at the spin speed: the reel decelerates without a jolt.
            place(i, from + distance * (2 * s - s * s), (2 * distance * (1 - s)) / duration);
          } else {
            const settle = Math.min(1, (t - start - duration) / SETTLE);
            const eased = settle * settle * (3 - 2 * settle);
            place(i, letterTile + OVERSHOOT * (1 - eased), 0);
            if (settle >= 1) r.done = true;
          }
          return;
        }
        r.v = TOP_SPEED * Math.min(1, (t - START_AT) / RAMP) ** 2;
        const next = r.p + r.v * dt;
        // Land from the top of a loop so every reel travels the same distance.
        if (landAt !== null && t >= landAt + i * LAND_STAGGER && next >= loop) {
          const from = next - loop;
          const distance = letterTile + OVERSHOOT - from;
          r.land = { start: t, from, distance, duration: (2 * distance) / r.v };
          place(i, from, r.v);
          return;
        }
        r.p = next % loop;
        place(i, r.p, r.v);
      });

      if (landAt !== null && doneAt === null && reels.every((r) => r.done)) doneAt = t;
      if (doneAt !== null && t >= doneAt + (reduce ? 0 : HOLD)) {
        setLanded(true);
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    };
    // The reel set is fixed for the preloader's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    if (lockScroll) html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [lockScroll]);

  useEffect(() => {
    if (!exiting) return;
    const t = setTimeout(
      () => {
        setGone(true);
        onCompleteRef.current?.();
      },
      reducedMotion() ? 200 : 1400 * k,
    );
    return () => clearTimeout(t);
  }, [exiting, k]);

  if (gone) return null;

  const s = (v) => (v * k).toFixed(3) + "s";
  const ff = `"${font.replace(/"/g, "")}", Satoshi, sans-serif`;
  // Reel size: all reels fit the width on phones, stay generous on desktop.
  const gap = "min(.55vw, 6px)";
  const colW = `min(${(44 / n).toFixed(2)}vw, 125px, ${(30 / 1.38).toFixed(2)}vh)`;
  const colH = `calc(${colW} * 1.38)`;
  const css = `
@keyframes siIn { from { transform: translateY(40px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
@keyframes siUp { to { transform: translateY(-115vh) } }
@keyframes siDown { to { transform: translateY(115vh) } }
@keyframes siOut { 0% { opacity: 1; visibility: visible } 99% { opacity: 0; visibility: visible } 100% { opacity: 0; visibility: hidden } }
@keyframes siBg { to { background-color: transparent } }
@media (prefers-reduced-motion: reduce) {
  .si-root.is-exiting { animation: siOut 0.2s ease forwards !important }
  .si-root * { animation: none !important; filter: none !important }
}`;

  return (
    <div
      className={`si-root${exiting ? " is-exiting" : ""}`}
      role="status"
      aria-label="Loading SavaKlodin"
      aria-busy={!exiting}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1e4,
        overflow: "hidden",
        backgroundColor: background,
        pointerEvents: "auto",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        animation: exiting
          ? `siBg ${s(0.9)} cubic-bezier(0.65,0,0.35,1) ${s(0.15)} forwards, siOut 0.01s linear ${s(1.3)} forwards`
          : "none",
        ...style,
      }}
    >
      <style>{css}</style>
      <div
        style={{
          display: "flex",
          gap,
          alignItems: "center",
          transform: `translateY(calc(${colW} * -.25))`,
        }}
      >
        {letters.map((ch, i) => {
          const c = cols[i % cols.length];
          const up = i % 2 === 0;
          return (
            // Exit: reels leave in alternating directions, like the hero rows.
            <div
              key={i}
              style={{
                position: "relative",
                top: up ? 0 : `calc(${colW} * .5)`,
                animation: exiting
                  ? `${up ? "siUp" : "siDown"} ${s(1)} cubic-bezier(0.76,0,0.24,1) ${s(i * 0.06)} forwards`
                  : "none",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: colW,
                  height: colH,
                  borderRadius: up ? "999px 999px 22px 22px" : "22px 22px 999px 999px",
                  overflow: "hidden",
                  background: c,
                  opacity: 0,
                  animation: `siIn ${s(0.7)} cubic-bezier(0.22,1,0.36,1) ${s(0.05 + i * 0.05)} forwards`,
                }}
              >
                <div
                  ref={(el) => (strips.current[i] = el)}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: 0,
                    height: `${stripTiles * 100}%`,
                    display: "flex",
                    flexDirection: "column",
                    willChange: "transform, filter",
                  }}
                >
                  {Array.from({ length: stripTiles }, (_, t) => {
                    const isLetter = t === letterTile;
                    const pic = t % loop; // the tile after the loop repeats picture 0
                    const tileColor = isLetter ? c : cols[(i + pic + 1) % cols.length];
                    const src = pics.length ? pics[(i * 3 + pic * 5) % pics.length] : "";
                    return (
                      <div
                        key={t}
                        style={{
                          flex: "1 1 0",
                          minHeight: 0,
                          background: tileColor,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {isLetter ? (
                          <span
                            style={{
                              fontFamily: ff,
                              fontWeight: weight,
                              fontSize: `calc(${colW} * 1.05)`,
                              lineHeight: 1,
                              letterSpacing: "-0.04em",
                              color: "#ffffff",
                              // Lower windows round off at the bottom: lift their letter a
                              // quarter column so it sits clear of the curve.
                              transform: up ? "translateY(4%)" : `translateY(calc(4% - ${colW} * 0.25))`,
                            }}
                          >
                            {ch}
                          </span>
                        ) : src ? (
                          <img
                            data-startup-image=""
                            {...responsiveImage(src, "(max-width: 809px) 20vw, 12vw")}
                            alt=""
                            style={{ width: "78%", height: "78%", objectFit: "contain", display: "block" }}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
ScoopIntro.displayName = "Scoop Intro";
