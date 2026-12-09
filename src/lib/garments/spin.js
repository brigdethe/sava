// Drag-to-spin with momentum, locked to the vertical axis.
//
// While dragging, the target angle follows the pointer. On release the pointer's
// recent speed carries on and bleeds off exponentially (frame-rate independent).
// The displayed angle eases toward the target, which removes pointer jitter and
// gives the turn its silky feel.
export class SpinController {
  constructor(el, params) {
    this.el = el;
    this.params = params; // { sensitivity, friction, smoothing, maxSpeed }
    this.angle = 0;       // displayed angle (rad)
    this.target = 0;      // where the angle is heading
    this.velocity = 0;    // rad/s, used after release
    this.dragging = false;
    this.samples = [];
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('blur', this.onUp);
    el.addEventListener('lostpointercapture', this.onUp);
  }

  onDown = (e) => {
    this.dragging = true;
    this.velocity = 0;
    this.lastX = e.clientX;
    this.samples = [{ t: performance.now(), a: this.target }];
    this.el.setPointerCapture?.(e.pointerId);
    this.el.style.cursor = 'grabbing';
  };

  onMove = (e) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    this.lastX = e.clientX;
    this.target += dx * this.params.sensitivity;
    const now = performance.now();
    this.samples.push({ t: now, a: this.target });
    while (this.samples.length > 2 && now - this.samples[0].t > 100) this.samples.shift();
  };

  onUp = () => {
    if (!this.dragging) return;
    this.dragging = false;
    this.el.style.cursor = 'grab';
    const s = this.samples;
    if (s.length >= 2) {
      const a = s[0], b = s[s.length - 1];
      const dt = Math.max(16, b.t - a.t) / 1000;
      const idle = performance.now() - b.t; // finger paused before release => no fling
      this.velocity = idle > 80 ? 0 : (b.a - a.a) / dt;
      const m = this.params.maxSpeed;
      this.velocity = Math.max(-m, Math.min(m, this.velocity));
    }
  };

  /** Give the shirt a push programmatically (used by tests and later by scroll). */
  fling(radPerSec) { this.velocity = radPerSec; }

  dispose() {
    this.el.removeEventListener('pointerdown',this.onDown);
    window.removeEventListener('pointermove',this.onMove);
    window.removeEventListener('pointerup',this.onUp);
    window.removeEventListener('pointercancel',this.onUp);
    window.removeEventListener('blur',this.onUp);
    this.el.removeEventListener('lostpointercapture',this.onUp);
  }

  update(dt) {
    const p = this.params;
    if (!this.dragging) {
      this.target += this.velocity * dt;
      this.velocity *= Math.exp(-p.friction * dt);
      if (Math.abs(this.velocity) < 0.001) this.velocity = 0;
    }
    // Critically-damped style easing toward the target.
    const k = 1 - Math.exp(-p.smoothing * dt);
    this.angle += (this.target - this.angle) * k;
    return this.angle;
  }
}
