// Records an element's width in a LayoutFit and redraws when it changes.
import type { Element } from "gpui-kit";
import type { LayoutFit } from "../layout-fit";

/**
 * Measures an element's width.
 * @param fit Where the width is recorded.
 * @param id The element's id, which is also the width's key.
 * @param element A `div`, `h_flex` or `v_flex`.
 * @returns The measured element.
 */
export const measure = (fit: LayoutFit, id: string, element: Element): Element =>
  element.id(id).on_size_change((size, cx) => {
    if (fit.measured(id, size.width)) cx.notify();
  });
