import { div, type Color, type Element } from "gpui-kit";
import type { Theme } from "./theme";

/**
 * The editor and appearance of an {@link inputField}.
 */
export type InputFieldOptions = {
  id: string;
  /**
   * A styled native Input or Textarea. Leave it out for an inert field.
   */
  input?: Element;
  /**
   * The minimum height, in px.
   */
  height?: number;
  paddingX?: number;
  radius?: number;
  background?: Color;
  /**
   * Highlights the border while the editor is active.
   */
  active?: boolean;
  /**
   * Aligns an editor that can grow vertically to the top of the field.
   */
  multiline?: boolean;
};

/**
 * Frames an editor without owning its value, focus, or key bindings.
 * @param t The theme.
 * @param options The editor and field styling.
 * @returns The field.
 */
export function inputField(t: Theme, options: InputFieldOptions): Element {
  const { input, background } = options;
  return div()
    .id(options.id)
    .flex_1()
    .min_w_0()
    .min_h(options.height ?? 28)
    .px(options.paddingX ?? 8)
    .flex()
    .when(options.multiline === true, (el) => el.items_start())
    .when(options.multiline !== true, (el) => el.items_center())
    .rounded(options.radius ?? 6)
    .border_1()
    .border_color(options.active === true ? t.accent : t.border)
    .when(background !== undefined, (el) => el.bg(background!))
    .when(input === undefined, (el) => el.opacity(0.45))
    .when(input !== undefined, (el) => el.cursor_text().child(input!));
}
