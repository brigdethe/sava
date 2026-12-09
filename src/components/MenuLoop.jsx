import { useEffect, useState } from "react";
import routes from "../data/menu-loop.json";
import "./menu-loop.css";

export default function MenuLoop() {
  const [phone, setPhone] = useState(() => matchMedia("(max-width:809px)").matches);

  useEffect(() => {
    const media = matchMedia("(max-width:809px)");
    const update = () => setPhone(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);

  const route = routes[phone ? "phone" : "desktop"];
  return (
    <svg className="menu-loop" viewBox={route.viewBox.join(" ")} preserveAspectRatio="none" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="sava-menu-loop-blue" x1="0" y1="600" x2="1000" y2="950" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2534df" />
          <stop offset=".55" stopColor="#3e46ff" />
          <stop offset="1" stopColor="#2938e9" />
        </linearGradient>
        <mask id="sava-menu-loop-reveal" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x={route.viewBox[0]} y={route.viewBox[1]} width={route.viewBox[2]} height={route.viewBox[3]}>
          <path className="menu-loop-reveal" d={route.d} pathLength="1" />
        </mask>
      </defs>
      <path className="menu-loop-stroke" d={route.d} mask="url(#sava-menu-loop-reveal)" />
    </svg>
  );
}
