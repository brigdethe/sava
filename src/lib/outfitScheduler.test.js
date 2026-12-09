import test from "node:test";
import assert from "node:assert/strict";
import * as scheduling from "./outfitScheduler.js";

function fixture(draw, autoShuffleAt = () => null) {
  let time = 0;
  let id = 0;
  const frames = new Map();
  const timers = new Map();
  const scheduler = scheduling.createOutfitScheduler({
    draw,
    autoShuffleAt,
    now: () => time,
    requestFrame(callback) { frames.set(++id, callback); return id; },
    cancelFrame(key) { frames.delete(key); },
    setTimer(callback, delay) { timers.set(++id, { callback, due: time + delay }); return id; },
    clearTimer(key) { timers.delete(key); },
  });
  return {
    scheduler, frames, timers,
    tick(next) {
      time = next;
      for (const [key, timer] of timers) {
        if (timer.due <= time) {
          timers.delete(key);
          timer.callback();
        }
      }
      const batch = [...frames.values()];
      frames.clear();
      for (const draw of batch) draw(time);
    },
  };
}

test("coalesces wakes and leaves no frames queued after the settled pose", () => {
  let remaining = 0;
  const draws = [];
  const { scheduler, frames, tick } = fixture((time, delta) => {
    draws.push([time, delta]);
    return remaining-- > 0;
  });
  scheduler.wake();
  scheduler.wake();
  assert.equal(frames.size, 1);
  tick(16);
  tick(6000);
  assert.deepEqual(draws, [[16, .016]]);
  remaining = 1;
  scheduler.wake();
  tick(6016);
  tick(6032);
  tick(6048);
  assert.deepEqual(draws, [[16, .016], [6016, .016], [6032, .016]]);
  assert.equal(frames.size, 0);
});

test("an in-frame fit tween runs through to settlement without a duplicate frame", () => {
  let draws = 0;
  const { scheduler, frames, tick } = fixture(() => {
    draws++;
    if (draws === 1) scheduler.wake();
    return draws < 3;
  });
  scheduler.wake();
  tick(16);
  assert.equal(frames.size, 1);
  tick(32);
  tick(48);
  assert.equal(draws, 3);
  assert.equal(frames.size, 0);
});

test("pausing clears pending work and visible re-entry paints the latest layout", () => {
  let width = 1440;
  const paints = [];
  const { scheduler, frames, tick } = fixture(() => { paints.push(width); return false; });
  scheduler.wake();
  tick(16);
  scheduler.setActive(false);
  width = 390;
  scheduler.wake();
  tick(1200);
  assert.deepEqual(paints, [1440]);
  scheduler.setActive(true);
  tick(1216);
  assert.deepEqual(paints, [1440, 390]);
  scheduler.wake();
  scheduler.dispose();
  scheduler.setActive(true);
  tick(1232);
  assert.deepEqual(paints, [1440, 390]);
  assert.equal(frames.size, 0);
});

test("idle shuffle uses one due timer, reschedules on interaction, and cancels while paused", () => {
  let due = 100;
  const draws = [];
  const { scheduler, frames, timers, tick } = fixture(time => { draws.push(time); return false; }, () => due);
  scheduler.wake();
  tick(16);
  assert.equal(frames.size, 0);
  tick(99);
  assert.deepEqual(draws, [16]);
  due = 180;
  scheduler.wake();
  tick(112);
  assert.deepEqual([...timers.values()].map(timer => timer.due), [180]);
  tick(180);
  assert.deepEqual(draws, [16, 112, 180]);
  due = 260;
  scheduler.wake();
  tick(196);
  scheduler.setActive(false);
  tick(250);
  assert.equal(timers.size, 0);
  scheduler.setActive(true);
  tick(251);
  assert.deepEqual([...timers.values()].map(timer => timer.due), [260]);
  scheduler.dispose();
  tick(260);
  assert.deepEqual(draws, [16, 112, 180, 196, 251]);
  assert.equal(timers.size, 0);
});
