// The compact property menu's surface and search input.
import { div, svg, type Context, type Element } from "gpui-kit";
import { h_flex, Input, type InputState, v_flex } from "gpui-base";
import { HERDR_ICONS } from "../icons";
import { choicesHeight, flyoutTop, MENU, menuMetrics } from "../menu-metrics";
import { MENU_ROW_STYLE, MENU_SURFACE } from "../tokens";
import { menuScrollList } from "./popover";
import type { Theme } from "./theme";

/**
 * A compact menu panel on `popover`. It consumes presses so an outside-dismiss surface beneath
 * doesn't close it.
 * @param t The theme.
 * @param width The panel's width.
 * @param padding Its padding; default the Task menu's.
 * @returns The panel; add rows as children.
 */
export const menuPanel = (t: Theme, width: number, padding: number = MENU.padding): Element =>
  v_flex()
    .w(width)
    .flex_none()
    .p(padding)
    .rounded(MENU_SURFACE.radius)
    .bg(t.popover)
    .border_1()
    .border_color(t.border)
    .text_color(t.foreground)
    .on_mouse_down("left", (_event, cx) => cx.stop_propagation())
    .on_mouse_down("right", (_event, cx) => cx.stop_propagation());

/**
 * Options for a compact menu built from standard menu row descriptors.
 */
export type ActionMenuOptions = {
  id: string;
  width: number;
  items: readonly MenuRowOptions[];
};

/**
 * Renders an action menu surface; use it inline or as the content of a popover.
 * @param t The theme.
 * @param options The surface identity, width, and ordered actions.
 * @returns A menu whose item callbacks, selection, and dismissal are caller-owned.
 */
export function actionMenu(t: Theme, options: ActionMenuOptions): Element {
  return menuPanel(t, options.width)
    .id(options.id)
    .children(options.items.map((item) => menuRow(t, item)));
}

/**
 * What a {@link menuRow} shows and does.
 */
export type MenuRowOptions = {
  /**
   * The row id, from a domain id and namespaced by region.
   */
  id: string;
  label: string;
  /**
   * A leading icon or visual, already styled by the consumer.
   */
  leading?: Element;
  /**
   * Content after the label and before the flyout arrow and checkmark.
   */
  trailing?: Element;
  /**
   * Whether this row opens a child menu.
   */
  flyout?: boolean;
  /**
   * Whether this choice is checked.
   */
  checked?: boolean;
  /**
   * Whether this is the current keyboard selection.
   */
  selected?: boolean;
  /**
   * Whether this row is unavailable; disabled rows have no hover or press handler.
   */
  disabled?: boolean;
  tooltip?: string;
  /**
   * The press handler; without one the row is inert and dimmed.
   */
  onClick?: (cx: Context) => void;
};

/**
 * A compact menu item with optional flyout and checkmark affordances.
 * @param t The theme.
 * @param options What the row shows and does.
 * @returns The menu row.
 */
export function menuRow(t: Theme, options: MenuRowOptions): Element {
  const enabled = options.disabled !== true && options.onClick !== undefined;
  const selected = options.selected ?? false;
  return h_flex()
    .id(options.id)
    .h(MENU.row)
    .flex_none()
    .px(MENU_ROW_STYLE.paddingX)
    .gap(MENU_ROW_STYLE.gap)
    .items_center()
    .rounded(MENU_ROW_STYLE.radius)
    .text_size(MENU_ROW_STYLE.textSize)
    .text_color(enabled ? t.foreground : t.dim)
    .disabled(!enabled)
    .selected(selected)
    .when(selected, (el) => el.bg(t.selected))
    .when(options.tooltip !== undefined, (el) => el.tooltip(options.tooltip!))
    .when(enabled, (el) =>
      el
        .cursor_pointer()
        .hover((style) => style.bg(t.hover))
        .on_click((_event, cx) => {
          cx.stop_propagation();
          options.onClick!(cx);
        }),
    )
    .when(options.leading !== undefined, (el) => el.child(options.leading!))
    .child(div().flex_1().min_w(0).truncate().child(options.label))
    .when(options.trailing !== undefined, (el) => el.child(options.trailing!))
    .when(options.flyout === true, (el) =>
      el.child(
        svg(HERDR_ICONS.chevronRight)
          .size(MENU_ROW_STYLE.affordanceSize)
          .flex_none()
          .text_color(t.muted),
      ),
    )
    .when(options.checked === true, (el) =>
      el.child(svg(HERDR_ICONS.check).size(MENU.icon).flex_none().text_color(t.foreground)),
    );
}

/**
 * An action or an opener for a submenu. Choice rows use the same height as {@link menuRow}.
 */
export type FlyoutMenuItem = Omit<MenuRowOptions, "flyout" | "onClick"> &
  (
    | { onClick?: MenuRowOptions["onClick"]; submenu?: never }
    | {
        onClick?: never;
        /**
         * Builds the currently open submenu. An optional fixed header is sized like a
         * {@link menuInput}. Supply an empty-state row when there are no choices to show.
         */
        submenu: () => { rows: readonly Element[]; header?: Element };
      }
  );

/**
 * The parent rows and controlled submenu state for {@link flyoutMenu}.
 */
export type FlyoutMenuOptions = {
  id: string;
  width?: number;
  flyoutWidth?: number;
  items: readonly FlyoutMenuItem[];
  /**
   * The ID of the open submenu's parent row, or undefined.
   */
  activeId: string | undefined;
  /**
   * Requests opening a submenu or closing it when entering an enabled direct action.
   */
  onActiveChange: (id: string | undefined, cx: Context) => void;
};

/**
 * Renders a Tasks-style action menu with a submenu to its right in the same floating surface.
 * Use as the content of a single popover or popup. It reserves the submenu's space while
 * closed so native edge fitting doesn't shift the parent as the pointer opens a child.
 * @param t The theme.
 * @param options Parent rows, active submenu, and change callback. The caller owns keyboard
 * navigation and must clear activeId when dismissing the enclosing surface.
 * @returns The parent and, when active, an adjacent scrollable submenu.
 */
export function flyoutMenu(t: Theme, options: FlyoutMenuOptions): Element {
  const { id, items, activeId, onActiveChange } = options;
  const metrics = menuMetrics({
    rows: items.length,
    width: options.width ?? MENU.width,
    flyoutWidth: options.flyoutWidth ?? MENU.flyoutWidth,
  });
  const hasFlyouts = items.some((item) => item.disabled !== true && item.submenu !== undefined);
  // Even a one-row parent needs room for a child heading and one full choice.
  const surfaceHeight = hasFlyouts
    ? Math.max(metrics.height, metrics.padding * 2 + metrics.inputHeight + metrics.row)
    : metrics.height;
  const change = (next: string | undefined, cx: Context) => {
    if (next !== activeId) onActiveChange(next, cx);
  };
  const renderParentRow = (item: FlyoutMenuItem) => {
    const flyout = item.submenu !== undefined;
    const onClick = flyout ? (cx: Context) => change(item.id, cx) : item.onClick;
    const row = menuRow(t, {
      ...item,
      flyout,
      selected: item.selected === true || (flyout && item.id === activeId && !item.disabled),
      onClick,
    });
    if (item.disabled || onClick === undefined) return row;
    return row.on_hover((hovered, cx) => {
      // Don't close on exit: the pointer may be crossing the gap into the child.
      if (hovered) change(flyout ? item.id : undefined, cx);
    });
  };

  const surface = h_flex()
    .id(id)
    .flex_none()
    .items_start()
    .gap(metrics.gap)
    .w(metrics.width + (hasFlyouts ? metrics.gap + metrics.flyoutWidth : 0))
    .h(surfaceHeight)
    .child(
      menuPanel(t, metrics.width)
        .id(`${id}-parent`)
        .h(metrics.height)
        .children(items.map(renderParentRow)),
    );

  const index = items.findIndex(
    (item) => item.id === activeId && !item.disabled && item.submenu !== undefined,
  );
  const submenu = items[index]?.submenu?.();
  if (!submenu) return surface;

  const { header, rows } = submenu;
  const headerHeight = header === undefined ? 0 : metrics.inputHeight;
  const budget = Math.floor((surfaceHeight - metrics.padding * 2 - headerHeight) / metrics.row);
  const viewport = choicesHeight(metrics, rows.length, budget);
  const top = flyoutTop(
    { ...metrics, height: surfaceHeight },
    index,
    rows.length,
    header !== undefined,
    budget,
  );
  return surface.child(
    div()
      .flex_none()
      .pt(top)
      .child(
        menuPanel(t, metrics.flyoutWidth)
          .id(`${id}-child`)
          .when(header !== undefined, (panel) =>
            panel.child(div().flex_none().h(headerHeight).child(header!)),
          )
          .child(menuScrollList(`${id}-choices`, viewport, rows).h(viewport).flex_none()),
      ),
  );
}

/**
 * A menu's native search input, keeping the caller's keyboard context.
 * @param t The theme.
 * @param input The input's state, created outside render.
 * @param context The key context its bindings use.
 * @param height Its height; default the Task menu's.
 * @returns The input.
 */
export const menuInput = (
  t: Theme,
  input: InputState,
  context: string,
  height: number = MENU.inputHeight,
): Element =>
  div()
    .h(height)
    .flex_none()
    .key_context(context)
    .child(
      Input.new(input)
        .h(height)
        .px(MENU_SURFACE.inputPaddingX)
        .rounded(MENU_SURFACE.inputRadius)
        .border_1()
        .border_color(t.input)
        .text_size(MENU_SURFACE.inputTextSize),
    );
