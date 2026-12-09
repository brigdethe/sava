import { useEffect, useRef, useState } from "react";

export function useDraggablePanel(enabled = true) {
  const panelRef = useRef(null),
    drag = useRef(null);
  const [position, setPosition] = useState(null),
    [isDragging, setDragging] = useState(false);
  const clamp = (x, y) => {
    const rect = panelRef.current.getBoundingClientRect(),
      inset = 12;
    return {
      x: Math.max(inset, Math.min(x, innerWidth - rect.width - inset)),
      y: Math.max(inset, Math.min(y, innerHeight - rect.height - inset)),
    };
  };
  useEffect(() => {
    if (!enabled || !panelRef.current) return;
    const contain = () =>
      setPosition((previous) => {
        if (!previous || !panelRef.current) return previous;
        const next = clamp(previous.x, previous.y);
        return next.x === previous.x && next.y === previous.y ? previous : next;
      });
    const resize = new ResizeObserver(contain);
    resize.observe(panelRef.current);
    window.addEventListener("resize", contain, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", contain);
    };
  }, [enabled]);
  const end = (event) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const dragHandleProps = {
    "aria-label": "Move controller. Use arrow keys to reposition.",
    onPointerDown(event) {
      if (event.button !== 0) return;
      event.preventDefault();
      const rect = panelRef.current.getBoundingClientRect();
      drag.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        left: rect.left,
        top: rect.top,
      };
      setPosition(clamp(rect.left, rect.top));
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event) {
      const start = drag.current;
      if (!start || start.id !== event.pointerId) return;
      setPosition(
        clamp(
          start.left + event.clientX - start.x,
          start.top + event.clientY - start.y,
        ),
      );
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture() {
      drag.current = null;
      setDragging(false);
    },
    onKeyDown(event) {
      const direction = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[event.key];
      if (!direction) return;
      event.preventDefault();
      const rect = panelRef.current.getBoundingClientRect(),
        step = event.shiftKey ? 1 : 10;
      setPosition(
        clamp(rect.left + direction[0] * step, rect.top + direction[1] * step),
      );
    },
  };
  return {
    panelRef,
    isDragging,
    dragHandleProps,
    panelStyle: position
      ? { left: position.x, top: position.y, bottom: "auto", right: "auto" }
      : undefined,
  };
}
