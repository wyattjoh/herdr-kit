// Stale content held under a spinner while its replacement loads, and the replacement's rows
// fading in one after another. Pair with a `PendingReveal` for the state.
import { div, svg, type Color, type Element } from "gpui-kit";
import { v_flex } from "gpui-base";
import { tint } from "../color";
import { HERDR_ICONS } from "../icons";
import type { PendingReveal } from "../pending-reveal";
import { PENDING, TEXT } from "../tokens";
import type { Theme } from "./theme";

/**
 * What a {@link pendingOverlay} holds and how it waits.
 */
export type PendingOverlayOptions = {
  /**
   * The root's id; the content, scrim and spinner append `-content`, `-scrim` and `-spinner`.
   */
  id: string;
  /**
   * Whether to render the scrim and spinner, usually `PendingReveal.showingOverlay`. For an
   * immediate overlay this can be `PendingReveal.pending`.
   */
  pending: boolean;
  /**
   * What stays on screen meanwhile: the current page, list or document.
   */
  content: Element;
  /**
   * Text under the spinner, like `Fetching page 3`; omitted by default.
   */
  label?: string;
  /**
   * The content's opacity while pending; default `PENDING.dim`.
   */
  dim?: number;
  /**
   * `braille` animates text frames; `ring` turns Herdr's spinner icon. Default `braille`.
   */
  spinner?: "braille" | "ring";
  /**
   * Whether to lay a surface-colored scrim over the faded content; default true.
   */
  scrim?: boolean;
};

const spinnerOf = (t: Theme, id: string, kind: "braille" | "ring"): Element =>
  kind === "ring"
    ? svg(HERDR_ICONS.spinner).size(PENDING.spinnerSize).text_color(t.accent).spin(PENDING.spinMs)
    : div()
        .id(id)
        .text_size(PENDING.spinnerSize)
        .text_color(t.accent)
        .frames([...PENDING.frames], PENDING.frameMs);

/**
 * Keeps content on screen while its replacement loads: faded, under a scrim with a centered
 * spinner and an optional label. It fills its parent's remaining height, so give it a flex
 * column parent, and place it where the content would go.
 * @param t The theme.
 * @param options The content, whether it is pending, and the knobs.
 * @returns The content, wrapped.
 */
export function pendingOverlay(t: Theme, options: PendingOverlayOptions): Element {
  const { id, pending, content, label } = options;
  const overlay = v_flex()
    .id(`${id}-scrim`)
    .absolute()
    .inset_0()
    .items_center()
    .justify_center()
    .gap(PENDING.gap)
    .when(options.scrim !== false, (el) => el.bg(tint(t.surface, PENDING.scrimAlpha) as Color))
    .child(spinnerOf(t, `${id}-spinner`, options.spinner ?? "braille"))
    .when(label !== undefined, (el) =>
      el.child(div().text_size(TEXT.label).text_color(t.muted).child(label!)),
    );
  return v_flex()
    .id(id)
    .relative()
    .flex_1()
    .min_h_0()
    .min_w_0()
    .child(
      v_flex()
        .id(`${id}-content`)
        .flex_1()
        .min_h_0()
        .min_w_0()
        .opacity(pending ? (options.dim ?? PENDING.dim) : 1)
        .child(content),
    )
    .when(pending, (el) => el.child(overlay));
}

/**
 * How {@link revealRows} fades rows in.
 */
export type RevealRowsOptions = {
  /**
   * The delay added per row, in ms; default `PENDING.stagger`. Zero fades every row together.
   */
  stagger?: number;
  /**
   * One row's fade, in ms; default `PENDING.revealDuration`.
   */
  duration?: number;
};

/**
 * Wraps rows so each finished load fades them in one after another. Rows keep their own ids;
 * each wrapper's id carries the reveal's generation, so a new batch starts hidden.
 * @param state The view's reveal state.
 * @param id The wrappers' id prefix; each appends the generation and the row's index.
 * @param rows The rows, in order.
 * @param options The stagger and fade length.
 * @returns The wrapped rows, for a list's `children`.
 */
export function revealRows(
  state: PendingReveal,
  id: string,
  rows: readonly Element[],
  options: RevealRowsOptions = {},
): Element[] {
  const stagger = options.stagger ?? PENDING.stagger;
  const duration = options.duration ?? PENDING.revealDuration;
  return rows.map((row, index) =>
    v_flex()
      .id(`${id}-${state.generation}-${index}`)
      .flex_none()
      .min_w_0()
      .opacity(state.shown ? 1 : 0)
      .transition("opacity", {
        duration,
        delay: Math.min(index * stagger, PENDING.maxDelay),
        easing: "ease-out",
      })
      .child(row),
  );
}
