import { Popover, v_flex } from "gpui-base";
import type { Anchor, Context, Element, FocusHandle, MouseButton } from "gpui-kit";

/**
 * The trigger, content and controlled state of a {@link menuPopover}.
 */
export type MenuPopoverOptions = {
  id: string;
  /**
   * The menu's corner pinned to the trigger.
   */
  anchor: Anchor;
  /**
   * Trigger button; omit for the native default. Use right for a row-anchored context menu.
   */
  mouseButton?: MouseButton;
  /**
   * The native focus handle to focus when the menu opens.
   */
  focus?: FocusHandle;
  open: boolean;
  onOpenChange: (open: boolean, cx: Context) => void;
  /**
   * The Popover handles activation. Do not put another toggle handler on the trigger.
   */
  trigger: Element;
  /**
   * Builds the content only while the menu is open.
   */
  menu: () => Element;
  /**
   * Caps the whole menu with a scrollbar. For wheel scrolling over just the rows, use
   * {@link menuScrollList} inside the content instead.
   */
  maxHeight?: number;
};

/**
 * A controlled menu that floats above the page instead of shifting it.
 * @param options The menu's trigger, content and controlled state.
 * @returns The popover.
 */
export function menuPopover(options: MenuPopoverOptions): Element {
  const { id, anchor, mouseButton, focus, open, onOpenChange, trigger, menu, maxHeight } = options;
  return Popover.new(id)
    .id(id)
    .anchor(anchor)
    .when(mouseButton !== undefined, (el) => el.mouse_button(mouseButton!))
    .when(focus !== undefined, (el) => el.track_focus(focus!))
    .open(open)
    .on_open_change(onOpenChange)
    .trigger(trigger)
    .when(open, (el) => {
      const content = menu();
      return el.content(
        maxHeight === undefined ? content : content.max_h(maxHeight).overflow_y_scrollbar(),
      );
    });
}

/**
 * The wheel-scrollable rows of a menu, separate from any fixed content like a search field.
 * @param id The scroll container's id.
 * @param maxHeight The list's height cap.
 * @param rows The menu rows.
 * @returns The scrolling list.
 */
export const menuScrollList = (id: string, maxHeight: number, rows: readonly Element[]): Element =>
  v_flex()
    .id(id)
    .max_h(maxHeight)
    .overflow_y_scroll()
    .children([...rows]);
