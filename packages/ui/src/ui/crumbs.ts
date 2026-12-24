// The breadcrumb band and the page title row under it.
import { div, svg, type Context, type Element } from "gpui-kit";
import { h_flex, type InputState, v_flex } from "gpui-base";
import { HERDR_ICONS } from "../icons";
import type { LayoutFit } from "../layout-fit";
import { MENU } from "../menu-metrics";
import { CRUMB, MENU_ROW_STYLE, PANEL, PICKER, TEXT, TITLE } from "../tokens";
import { BUTTON_STYLE } from "../toolbar";
import { foldChevron } from "./cards";
import { measure } from "./measure";
import { menuInput, menuPanel } from "./menu";
import { menuPopover, menuScrollList } from "./popover";
import { dataColor } from "./data-color";
import { letThrough, type Hold, type Theme } from "./theme";

/**
 * The separator drawn between crumbs.
 * @param t The theme.
 * @returns The separator.
 */
export const crumbSeparator = (t: Theme): Element =>
  div().flex_none().text_color(t.dim).child(CRUMB.separator);

/**
 * What the trail knows about a crumb it was given: an {@link Element} can't be read back, so
 * {@link crumb} and {@link crumbPicker} record it here.
 */
type CrumbMeta = {
  current: boolean;
  /**
   * Set by the band while the crumb sits in its overflow menu, to close it on navigation.
   */
  dismiss: ((cx: Context) => void) | undefined;
  /**
   * An inert copy at its full width, which the band measures while the crumb itself is shrunk.
   * Without one the crumb keeps its width.
   */
  copy: (() => Element) | undefined;
};

const crumbMeta = new WeakMap<Element, CrumbMeta>();

/**
 * How a {@link crumbBand} collapses when its crumbs don't fit.
 */
export type CrumbOverflow = {
  /**
   * The view's measured widths and menu state, created outside render.
   */
  fit: LayoutFit;
  /**
   * The press hold for the "…" crumb.
   */
  hold?: Hold;
};

/**
 * The band under the top bar, ruled off above and below, holding the crumbs with a separator
 * between each. It clips; given `overflow`, a trail that doesn't fit keeps its first crumb and
 * the current one (the last marked `current`, else the last) and collapses the others into a
 * "…" crumb that opens a menu of them. The current crumb then shrinks, its label truncated, to what
 * is left; one with its own icon, or wrapped by the caller, keeps its width.
 * @param t The theme.
 * @param crumbs The crumbs, root first.
 * @param id The band's id; default `breadcrumb`. Its parts are `<id>-slot-<index>`,
 *   `<id>-more`, `<id>-more-menu` and `<id>-more-menu-list`.
 * @param overflow How to collapse; omit it to only clip.
 * @returns The band.
 */
export function crumbBand(
  t: Theme,
  crumbs: readonly Element[],
  id = "breadcrumb",
  overflow?: CrumbOverflow,
): Element {
  const band = h_flex()
    .id(id)
    .flex_none()
    .min_w_0()
    .overflow_hidden()
    .h(CRUMB.height)
    .px(PANEL.padding)
    .gap(CRUMB.gap)
    .items_center()
    .border_t(1)
    .border_b(1)
    .border_color(t.border)
    .text_size(TEXT.label)
    .text_color(t.muted);
  const separated = (items: readonly Element[]) =>
    items.flatMap((item, index) => (index === 0 ? [item] : [crumbSeparator(t), item]));
  // With two crumbs or fewer there is no level to hide.
  if (overflow === undefined || crumbs.length < 3) return band.children(separated(crumbs));

  const { fit } = overflow;
  // The root is never "the current page" here: with nothing else marked, the trail's end stays.
  const current = crumbs.reduce(
    (found, item, index) => (index > 0 && crumbMeta.get(item)?.current === true ? index : found),
    -1,
  );
  const kept = current === -1 ? crumbs.length - 1 : current;
  const slotId = (index: number) => `${id}-slot-${index}`;
  const slot = (index: number) =>
    measure(fit, slotId(index), h_flex().flex_none()).child(crumbs[index]!);
  const widths = crumbs.map((_, index) => fit.width(slotId(index)));
  const bandWidth = fit.width(id);
  // Unknown widths count as fitting, so the first layout measures every crumb in place.
  const needed =
    PANEL.padding * 2 +
    widths.reduce<number>((sum, width) => sum + (width ?? 0), 0) +
    (crumbs.length - 1) * (CRUMB.separatorWidth + CRUMB.gap * 2);
  const collapsed = bandWidth !== undefined && needed > bandWidth;
  measure(fit, id, band);

  if (!collapsed) {
    fit.setOpen(id, false);
    return band.relative().children(separated(crumbs.map((_, index) => slot(index))));
  }

  const hidden = crumbs.map((_, index) => index).filter((i) => i !== 0 && i !== kept);
  const open = fit.isOpen(id);
  const setOpen = (next: boolean, cx: Context) => {
    fit.setOpen(id, next);
    cx.notify();
  };
  const close = (cx: Context) => setOpen(false, cx);
  const hold = overflow.hold ?? letThrough;
  const more = menuPopover({
    id: `${id}-more-menu`,
    anchor: "top_left",
    open,
    onOpenChange: setOpen,
    trigger: hold(
      h_flex()
        .id(`${id}-more`)
        .flex_none()
        .cursor_pointer()
        .hover((style) => style.text_color(t.foreground))
        .tooltip("Show hidden levels")
        .child(CRUMB.ellipsis),
    ),
    menu: () =>
      menuPanel(t, MENU.width)
        .id(`${id}-more-menu-list`)
        .text_size(TEXT.label)
        .text_color(t.muted)
        .children(
          hidden.map((index) => {
            const item = crumbs[index]!;
            const meta = crumbMeta.get(item);
            if (meta !== undefined) meta.dismiss = close;
            return (
              v_flex()
                .h(MENU.row)
                .flex_none()
                .px(MENU_ROW_STYLE.paddingX)
                .justify_center()
                .rounded(MENU_ROW_STYLE.radius)
                .hover((style) => style.bg(t.hover))
                // A crumb the caller wrapped can't be told to close the menu; the release can.
                .when(meta === undefined, (el) => el.on_mouse_up("left", (_event, cx) => close(cx)))
                .child(item)
            );
          }),
        ),
  });
  const copy = crumbMeta.get(crumbs[kept]!)?.copy;
  const last =
    copy === undefined
      ? slot(kept)
      : h_flex().id(`${id}-current`).flex_shrink(1).min_w_0().child(crumbs[kept]!);
  const copies =
    copy === undefined ? [] : [measure(fit, slotId(kept), h_flex().flex_none()).child(copy())];
  return (
    band
      .relative()
      .children(separated([slot(0), more, last]))
      // While the menu is shut, the hidden crumbs stay laid out below the clipped band, so their
      // widths stay current when the trail changes. So does a full-width copy of the shrunk one.
      .when(!open, (el) =>
        el.child(
          h_flex()
            .absolute()
            .top(CRUMB.height)
            .left(0)
            .opacity(0)
            .children([...hidden.map(slot), ...copies]),
        ),
      )
  );
}

/**
 * What a {@link crumb} shows and does.
 */
export type CrumbOptions = {
  id: string;
  label: string;
  /**
   * A leading mark, such as a status icon.
   */
  icon?: Element;
  /**
   * The trail ends here: drawn in the foreground.
   */
  current?: boolean;
  /**
   * Opens what the crumb names; without one the crumb is inert.
   */
  onClick?: (cx: Context) => void;
  tooltip?: string;
  /**
   * Whether the label shrinks and truncates (default) or keeps its width, as a key does.
   */
  truncate?: boolean;
  hold?: Hold;
};

/**
 * One step of the trail: muted, foreground on hover when it opens something, and foreground when
 * it is where the trail ends.
 * @param t The theme.
 * @param options What it shows and does.
 * @returns The crumb.
 */
export function crumb(t: Theme, options: CrumbOptions): Element {
  const { onClick } = options;
  const hold = options.hold ?? letThrough;
  const label = div().child(options.label);
  const meta: CrumbMeta = {
    current: options.current === true,
    dismiss: undefined,
    // An element can be placed once, so a caller's icon can't be drawn again in a copy.
    copy:
      options.icon === undefined && options.truncate !== false
        ? () => div().flex_none().child(options.label)
        : undefined,
  };
  const item = h_flex()
    .id(options.id)
    .min_w_0()
    .gap(CRUMB.itemGap)
    .items_center()
    .when(options.current === true, (el) => el.text_color(t.foreground))
    .when(options.tooltip !== undefined, (el) => el.tooltip(options.tooltip!))
    .when(onClick !== undefined, (el) =>
      el
        .cursor_pointer()
        .hover((s) => s.text_color(t.foreground))
        .on_click((_event, cx) => {
          meta.dismiss?.(cx);
          onClick!(cx);
        }),
    )
    .when(options.icon !== undefined, (el) => el.child(options.icon!))
    .child(options.truncate === false ? label.flex_none() : label.min_w_0().truncate());
  const built = onClick === undefined ? item : hold(item);
  crumbMeta.set(built, meta);
  return built;
}

/**
 * One choice of a {@link crumbPicker}: its name and an optional icon in its own color.
 */
export type PickerOption = {
  name: string;
  /**
   * The option's identity for its row id, selection and `pick`; defaults to `name`.
   */
  key?: string;
  /**
   * The icon's `svg()` path; when omitted, no icon is drawn.
   */
  icon?: string;
  /**
   * The icon's color (data, such as a user-picked color); when omitted, `muted`.
   */
  color?: string;
};

/**
 * What a {@link crumbPicker} offers.
 */
export type CrumbPickerOptions = {
  /**
   * The picker's id; its parts are `<id>-crumb`, `<id>-chevron`, `<id>-popover`,
   * `<id>-list`, `<id>-rows` and `<id>-<choice key>` (the name by default;
   * `<id>-all` for the "any" row).
   */
  id: string;
  /**
   * What choosing nothing is called, like "All projects".
   */
  any: string;
  choices: readonly PickerOption[];
  /**
   * The chosen option's key (or its name when it has no key); omit it or pass undefined for "any".
   */
  chosen?: string;
  open: boolean;
  /**
   * It's the last crumb, where the trail ends.
   */
  current: boolean;
  /**
   * Opens what the crumb names.
   */
  browse: (cx: Context) => void;
  /**
   * Picks a choice by key (or its name when it has no key), or undefined for "any".
   */
  pick: (key: string | undefined, cx: Context) => void;
  /**
   * The popover opened or closed.
   */
  setOpen: (open: boolean, cx: Context) => void;
  /**
   * The chevron's tooltip; default `Switch <id>`.
   */
  switchTooltip?: string;
  hold?: Hold;
  /**
   * Optional search field. The caller owns its state (and can initialize it with a placeholder,
   * such as `InputState.new({ placeholder: "Search…" })`); query filters rows without changing the
   * chosen label, which is always resolved from the full choices list.
   */
  search?: { input: InputState; query: string; context: string };
};

const optionIcon = (t: Theme, option: PickerOption): Element =>
  svg(option.icon!)
    .size(BUTTON_STYLE.iconSize)
    .flex_none()
    .text_color(dataColor(option.color, t.muted));

/**
 * A breadcrumb with a dropdown: the chosen option (or "any") with its icon, which browses it when
 * pressed, and a chevron after it, which opens a list of the others to switch to.
 * @param t The theme.
 * @param options What it offers.
 * @returns The picker.
 */
export function crumbPicker(t: Theme, options: CrumbPickerOptions): Element {
  const hold = options.hold ?? letThrough;
  const keyOf = (choice: PickerOption | undefined) => choice?.key ?? choice?.name;
  const chosen = options.choices.find((choice) => keyOf(choice) === options.chosen);
  const chosenName = chosen?.name ?? options.any;
  const option = (choice: PickerOption | undefined) => {
    const isChosen = keyOf(choice) === keyOf(chosen);
    return h_flex()
      .id(`${options.id}-${keyOf(choice) ?? "all"}`)
      .h(PICKER.optionHeight)
      .flex_none()
      .px(PICKER.optionPaddingX)
      .gap(PICKER.optionGap)
      .items_center()
      .text_size(TEXT.label)
      .text_color(isChosen ? t.foreground : t.muted)
      .hover((style) => style.bg(t.hover))
      .on_click((_event, cx) => {
        meta.dismiss?.(cx);
        options.pick(keyOf(choice), cx);
      })
      .when(choice?.icon !== undefined, (el) => el.child(optionIcon(t, choice!)))
      .child(
        div()
          .flex_1()
          .min_w_0()
          .truncate()
          .child(choice?.name ?? options.any),
      )
      .when(isChosen, (el) =>
        el.child(svg(HERDR_ICONS.check).size(BUTTON_STYLE.iconSize).flex_none()),
      );
  };
  const meta: CrumbMeta = {
    current: options.current,
    dismiss: undefined,
    copy: () =>
      h_flex()
        .gap(2)
        .items_center()
        .child(
          h_flex()
            .gap(CRUMB.itemGap)
            .items_center()
            .flex_none()
            .when(chosen?.icon !== undefined, (el) => el.child(optionIcon(t, chosen!)))
            .child(div().flex_none().child(chosenName)),
        )
        .child(
          h_flex()
            .px(PICKER.chevronPaddingX)
            .items_center()
            .flex_none()
            .child(foldChevron(t, true)),
        ),
  };
  const label = hold(
    h_flex()
      .id(`${options.id}-crumb`)
      .gap(CRUMB.itemGap)
      .items_center()
      .min_w_0()
      .cursor_pointer()
      .text_color(options.current ? t.foreground : t.muted)
      .hover((style) => style.text_color(t.foreground))
      .tooltip(`Browse ${chosenName}`)
      .on_click((_event, cx) => {
        meta.dismiss?.(cx);
        options.browse(cx);
      })
      .when(chosen?.icon !== undefined, (el) => el.child(optionIcon(t, chosen!)))
      .child(div().min_w_0().truncate().child(chosenName)),
  );
  const chevron = h_flex()
    .id(`${options.id}-chevron`)
    .flex_none()
    .px(PICKER.chevronPaddingX)
    .items_center()
    .cursor_pointer()
    .hover((style) => style.bg(t.hover))
    .rounded(PICKER.chevronRadius)
    .tooltip(options.switchTooltip ?? `Switch ${options.id}`)
    .child(foldChevron(t, true));
  const picker = h_flex()
    .gap(2)
    .items_center()
    .min_w_0()
    .child(label)
    .child(
      menuPopover({
        id: `${options.id}-popover`,
        open: options.open,
        anchor: "top_left",
        onOpenChange: (open, cx) => options.setOpen(open, cx),
        trigger: chevron,
        menu: () => {
          const query = options.search?.query.trim().toLocaleLowerCase();
          const visibleChoices =
            query === undefined || query === ""
              ? options.choices
              : options.choices.filter((choice) => choice.name.toLocaleLowerCase().includes(query));
          return v_flex()
            .id(`${options.id}-list`)
            .w(PICKER.width)
            .max_h(
              PICKER.rows * PICKER.optionHeight +
                (options.search === undefined ? 0 : MENU.inputHeight),
            )
            .rounded(PICKER.radius)
            .border_1()
            .border_color(t.input)
            .bg(t.popover)
            .when(options.search !== undefined, (el) =>
              el.child(
                menuInput(t, options.search!.input, options.search!.context, MENU.inputHeight),
              ),
            )
            .child(
              menuScrollList(`${options.id}-rows`, PICKER.rows * PICKER.optionHeight, [
                option(undefined),
                ...visibleChoices.map(option),
              ]),
            );
        },
      }),
    );
  crumbMeta.set(picker, meta);
  return picker;
}

/**
 * What a {@link titleRow} shows.
 */
export type TitleRowOptions = {
  /**
   * The row's id; default `page-title`. Its icon is `<id>-icon`; its trailing slot defaults to
   * `<id>-trailing`.
   */
  id?: string;
  /**
   * The trailing slot's id; defaults to `<id>-trailing`.
   */
  trailingId?: string;
  title: string;
  /**
   * A record's key or number, drawn muted before the title.
   */
  identifier?: string;
  /**
   * A leading icon, centered on the title's first line.
   */
  icon?: Element;
  /**
   * A trailing control, centered on the title's first line (a Copy ID button).
   */
  trailing?: Element;
  /**
   * Adds caller-owned interaction to the title slot without affecting trailing controls.
   */
  decorateTitle?: (slot: Element) => Element;
  /**
   * The view's measured widths, created outside render. With it, a title that can't fit beside
   * the identifier and the trailing control drops to its own full-width line under them.
   */
  fit?: LayoutFit;
};

/**
 * Whether the title has too little room beside what shares its line. Needs one layout first.
 */
function titleStacks(
  options: TitleRowOptions,
  id: string,
  trailingId: string,
  hasLead: boolean,
): boolean {
  const { fit, title } = options;
  const width = fit?.width(id);
  if (fit === undefined || width === undefined) return false;
  const beside = [
    hasLead ? fit.width(`${id}-lead`) : undefined,
    options.trailing === undefined ? undefined : fit.width(trailingId),
  ].filter((part) => part !== undefined);
  const room = beside.reduce((left, part) => left - part - TITLE.gap, width - PANEL.padding * 2);
  return room < Math.min(TITLE.minWidth, title.length * TITLE.characterWidth);
}

/**
 * The page's title in a row of its own under the breadcrumb band, ruled off below.
 * @param t The theme.
 * @param options What it shows.
 * @returns The row.
 */
export function titleRow(t: Theme, options: TitleRowOptions): Element {
  const id = options.id ?? "page-title";
  const trailingId = options.trailingId ?? `${id}-trailing`;
  const { fit } = options;
  const lineBox = (partId: string, child: Element) =>
    h_flex().id(partId).flex_none().h(TITLE.lineHeight).items_center().child(child);
  const title = div().min_w_0().text_color(t.foreground).child(options.title);
  const lead: Element[] = [];
  if (options.icon !== undefined) lead.push(lineBox(`${id}-icon`, options.icon));
  if ((options.identifier ?? "") !== "")
    lead.push(div().flex_none().text_color(t.muted).child(options.identifier!));
  const stacked = titleStacks(options, id, trailingId, lead.length > 0);
  const trailing =
    options.trailing === undefined ? undefined : lineBox(trailingId, options.trailing);
  const slot: Element = stacked ? title.w_full() : title.flex_1();
  const wrapped = options.decorateTitle?.(slot) ?? slot;
  // A caller's wrapper, not the slot inside it, is what takes the line.
  const decorated = stacked && options.decorateTitle ? div().w_full().child(wrapped) : wrapped;
  const row = h_flex()
    .id(id)
    .flex_none()
    .min_w_0()
    .px(PANEL.padding)
    .py(TITLE.paddingY)
    .gap(TITLE.gap)
    .items_start()
    .border_b(1)
    .border_color(t.border)
    .text_size(TITLE.textSize)
    .font_semibold();
  if (fit === undefined)
    return row
      .children([...lead, decorated])
      .when(trailing !== undefined, (el) => el.child(trailing!));

  // The lead is grouped so it can be measured as one; the trailing box is measured in place.
  const group =
    lead.length === 0
      ? []
      : [
          measure(fit, `${id}-lead`, h_flex().flex_none().gap(TITLE.gap).items_start()).children(
            lead,
          ),
        ];
  const end = trailing === undefined ? [] : [measure(fit, trailingId, trailing)];
  return measure(fit, id, row)
    .when(stacked, (el) => el.flex_wrap())
    .children(
      stacked ? [...group, div().flex_1(), ...end, decorated] : [...group, decorated, ...end],
    );
}

/**
 * The title and optional breadcrumb and metadata bands of a record header.
 */
export type RecordHeaderOptions = {
  id: string;
  title: TitleRowOptions;
  breadcrumbs?: Element;
  metadata?: Element;
};

/**
 * Stacks caller-built record chrome around a shared title row.
 * @param t The theme.
 * @param options The header identity, title, and optional surrounding bands.
 * @returns The header, kept outside the scrolling body.
 */
export function recordHeader(t: Theme, options: RecordHeaderOptions): Element {
  return v_flex()
    .id(options.id)
    .flex_none()
    .min_w_0()
    .when(options.breadcrumbs !== undefined, (el) => el.child(options.breadcrumbs!))
    .child(titleRow(t, { id: `${options.id}-title`, ...options.title }))
    .when(options.metadata !== undefined, (el) => el.child(options.metadata!));
}

/**
 * A title row's icon at the title's icon size.
 * @param t The theme.
 * @param icon The `svg()` path.
 * @param color Its color (data), else `muted`.
 * @returns The icon.
 */
export const titleIcon = (t: Theme, icon: string, color: string | undefined = undefined): Element =>
  svg(icon).size(TITLE.iconSize).flex_none().text_color(dataColor(color, t.muted));
