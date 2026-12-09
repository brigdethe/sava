export function createOutfitScheduler({
  draw,
  autoShuffleAt,
  now = () => performance.now(),
  requestFrame = requestAnimationFrame,
  cancelFrame = cancelAnimationFrame,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let frame = null;
  let timer = null;
  let last = 0;
  let drawing = false;
  let active = true;
  let disposed = false;

  function cancelTimer() {
    if (timer !== null) clearTimer(timer);
    timer = null;
  }

  function step(time) {
    frame = null;
    if (!active || disposed) return;
    const dt = Math.max(0, Math.min(0.05, (time - last) / 1000));
    last = time;
    drawing = true;
    const moving = draw(time, dt);
    drawing = false;
    if (!active || disposed) return;
    if (moving) {
      frame = requestFrame(step);
      return;
    }

    const due = autoShuffleAt();
    if (due !== null) timer = setTimer(wake, Math.min(2 ** 31 - 1, Math.max(1, Math.ceil(due - now()))));
  }

  function wake() {
    if (disposed || !active || drawing || frame !== null) return;
    cancelTimer();
    last = now();
    frame = requestFrame(step);
  }

  function pause() {
    if (frame !== null) cancelFrame(frame);
    frame = null;
    cancelTimer();
  }

  return {
    wake,
    setActive(next) {
      if (disposed || active === next) return;
      active = next;
      if (active) wake();
      else pause();
    },
    dispose() {
      disposed = true;
      pause();
    },
  };
}
