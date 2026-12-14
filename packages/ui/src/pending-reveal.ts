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
  private overlayVisible = false;
  private visible = true;
  private round = 0;
  private load = 0;

  /**
   * Whether a load is in flight, including before a delayed overlay is shown.
   * @returns True between {@link PendingReveal.start} and {@link PendingReveal.finish}.
   */
  get pending(): boolean {
    return this.waiting;
  }

  /**
   * Whether the pending overlay should be rendered. A delayed start leaves this false until
   * the load has waited long enough; finishing or superseding the load cancels that reveal.
   * @returns Whether the scrim and spinner should be visible.
   */
  get showingOverlay(): boolean {
    return this.overlayVisible;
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
   * Marks a load as started and redraws. An optional delay keeps the overlay hidden until the
   * load has lasted that long. Repeated starts during the same load do not restart the timer.
   * @param cx The view's context.
   * @param delay Minimum elapsed time in ms before showing the overlay; defaults to zero.
   */
  start(cx: RevealContext, delay = 0): void {
    if (this.waiting) return;
    this.waiting = true;
    this.overlayVisible = delay <= 0;
    const load = ++this.load;
    cx.notify();
    if (delay > 0) {
      cx.timer.after(delay, (next) => {
        if (!this.waiting || this.load !== load) return;
        this.overlayVisible = true;
        next.notify();
      });
    }
  }

  /**
   * Marks the load as done and, unless `reveal` is false, fades the new rows in.
   * @param cx The view's context.
   * @param reveal Whether to play the staggered fade; pass false when the load failed and the
   * old content simply comes back.
   */
  finish(cx: RevealContext, reveal = true): void {
    this.waiting = false;
    this.overlayVisible = false;
    this.load += 1;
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
