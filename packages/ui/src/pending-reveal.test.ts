import { describe, expect, test } from "bun:test";
import { PendingReveal, type RevealContext } from "./pending-reveal";
import { PENDING } from "./tokens";

const fakeContext = () => {
  const timers: { ms: number; handler: (cx: RevealContext) => void }[] = [];
  const cx = {
    notified: 0,
    notify() {
      cx.notified += 1;
    },
    timer: {
      after(ms: number, handler: (cx: RevealContext) => void) {
        timers.push({ ms, handler });
      },
    },
  };
  return { cx, timers };
};

describe("PendingReveal", () => {
  test("starts shown and idle", () => {
    const state = new PendingReveal();
    expect(state.pending).toBe(false);
    expect(state.showingOverlay).toBe(false);
    expect(state.shown).toBe(true);
    expect(state.generation).toBe(0);
  });

  test("start marks it pending once and redraws", () => {
    const { cx } = fakeContext();
    const state = new PendingReveal();
    state.start(cx);
    state.start(cx);
    expect(state.pending).toBe(true);
    expect(cx.notified).toBe(1);
  });

  test("delays the overlay, does not postpone repeated starts, and ignores a stale timer", () => {
    const { cx, timers } = fakeContext();
    const state = new PendingReveal();
    state.start(cx, 150);
    state.start(cx, 300);
    expect(state.pending).toBe(true);
    expect(state.showingOverlay).toBe(false);
    expect(timers).toHaveLength(1);
    expect(timers[0]!.ms).toBe(150);
    state.finish(cx, false);
    timers[0]!.handler(cx);
    expect(state.pending).toBe(false);
    expect(state.showingOverlay).toBe(false);
  });

  test("shows a delayed overlay only while the load remains pending", () => {
    const { cx, timers } = fakeContext();
    const state = new PendingReveal();
    state.start(cx, 150);
    timers[0]!.handler(cx);
    expect(state.pending).toBe(true);
    expect(state.showingOverlay).toBe(true);
  });

  test("zero delay preserves immediate overlay behavior", () => {
    const { cx } = fakeContext();
    const state = new PendingReveal();
    state.start(cx, 0);
    expect(state.pending).toBe(true);
    expect(state.showingOverlay).toBe(true);
  });

  test("finish hides the new rows for one frame, then shows them", () => {
    const { cx, timers } = fakeContext();
    const state = new PendingReveal();
    state.start(cx);
    state.finish(cx);
    expect(state.pending).toBe(false);
    expect(state.shown).toBe(false);
    expect(state.generation).toBe(1);
    expect(timers).toHaveLength(1);
    expect(timers[0]!.ms).toBe(PENDING.revealFrame);
    timers[0]!.handler(cx);
    expect(state.shown).toBe(true);
    expect(cx.notified).toBe(3);
  });

  test("finish without a reveal brings the old content back as is", () => {
    const { cx, timers } = fakeContext();
    const state = new PendingReveal();
    state.start(cx);
    state.finish(cx, false);
    expect(state.pending).toBe(false);
    expect(state.shown).toBe(true);
    expect(state.generation).toBe(0);
    expect(timers).toHaveLength(0);
  });
});
