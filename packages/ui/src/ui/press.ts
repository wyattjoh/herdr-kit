import type { Color, Context, Element } from "gpui-kit";

/**
 * Adds the standard pointer, background hover and click tail when a handler exists.
 * @param element The element to make pressable.
 * @param onClick The press handler, or undefined for an inert element.
 * @param hover The hover background.
 * @param hoverOpacity An optional opacity while hovered.
 * @returns The unchanged or pressable element.
 */
export const pressable = (
  element: Element,
  onClick: ((cx: Context) => void) | undefined,
  hover: Color,
  hoverOpacity?: number,
): Element => {
  if (onClick === undefined) return element;
  return element
    .cursor_pointer()
    .hover((style) =>
      hoverOpacity === undefined ? style.bg(hover) : style.bg(hover).opacity(hoverOpacity),
    )
    .on_click((_event, cx) => onClick(cx));
};
