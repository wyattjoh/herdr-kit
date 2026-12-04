import { div, type Context, type Element } from "gpui-kit";
import { Switch } from "gpui-base";
import type { Theme } from "./theme";

const WIDTH = 36;
const HEIGHT = 20;
const KNOB = 16;

/**
 * The controlled value and activation of a {@link switchControl}.
 */
export type SwitchOptions = {
  id: string;
  /**
   * The accessible name of the setting.
   */
  label: string;
  checked: boolean;
  /**
   * Receives the next value. Without it the switch is disabled.
   */
  onChange?: (checked: boolean, cx: Context) => void;
};

/**
 * An accent track with a knob, backed by the native switch for accessibility and activation.
 * @param t The theme.
 * @param options The switch's state and handler.
 * @returns The switch.
 */
export function switchControl(t: Theme, options: SwitchOptions): Element {
  const { checked, onChange } = options;
  return Switch.new(options.id)
    .accessibility_label(options.label)
    .checked(checked)
    .disabled(onChange === undefined)
    .w(WIDTH)
    .h(HEIGHT)
    .flex_none()
    .rounded(HEIGHT / 2)
    .p(2)
    .bg(checked ? t.accent : t.hover)
    .flex()
    .when(checked, (el) => el.justify_end())
    .when(onChange === undefined, (el) => el.opacity(0.45))
    .when(onChange !== undefined, (el) => el.cursor_pointer().on_change(onChange!))
    .child(
      div()
        .size(KNOB)
        .rounded(KNOB / 2)
        .bg(checked ? t.accent_foreground : t.muted),
    );
}
