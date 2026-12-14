// The state behind a pending overlay and its staggered reveal. Pure: the view context is typed
// structurally, so this module imports nothing from gpui-kit.
import { PENDING } from "./tokens";

/**
 * The part of a view context {@link PendingReveal} uses: a redraw request and a one-shot timer.
 * Both a render `Context` and a task's `AsyncContext` fit.
 */
export type RevealContext = {
  notify(): void;
  timer: { after(ms: number, handler: (cx: RevealContext) => void): unknown };
};

/**
 * Whether content is waiting for its replacement, and whether the replacement's rows are shown.
 * Create one per view in `init`, call {@link PendingReveal.start} when a load begins and
 * {@link PendingReveal.finish} when its data has landed.
 */
export class PendingReveal {
  private waiting = false;
  private visible = true;
  private round = 0;

  /**
   * Whether a load is in flight; the stale content stays faded under the spinner meanwhile.
   * @returns True between {@link PendingReveal.start} and {@link PendingReveal.finish}.
   */
  get pending(): boolean {
    return this.waiting;
  }

  /**
   * Whether the current rows are at full opacity; false for one frame after a finish.
   * @returns The rows' target visibility.
   */
  get shown(): boolean {
    return this.visible;
  }

  /**
   * Counts finished loads, so each batch of rows gets fresh element ids and fades in from zero.
   * @returns The number of finishes so far.
   */
  get generation(): number {
    return this.round;
  }

  /**
   * Marks a load as started and redraws.
   * @param cx The view's context.
   */
  start(cx: RevealContext): void {
    if (this.waiting) return;
    this.waiting = true;
    cx.notify();
  }

  /**
   * Marks the load as done and, unless `reveal` is false, fades the new rows in.
   * @param cx The view's context.
   * @param reveal Whether to play the staggered fade; pass false when the load failed and the
   * old content simply comes back.
   */
  finish(cx: RevealContext, reveal = true): void {
    this.waiting = false;
    if (!reveal) {
      cx.notify();
      return;
    }
    this.round += 1;
    this.visible = false;
    cx.notify();
    cx.timer.after(PENDING.revealFrame, (next) => {
      this.visible = true;
      next.notify();
    });
  }
}
