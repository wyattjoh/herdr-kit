# Chrome: frame, bars, crumbs, title, body

A screen stacks, inside `panelFrame`: `topBar`, `crumbBand`, `titleRow`, `panelBody`, then an optional `panelFooter`.

## panelFrame(t, id, floatWidth?)

The root column. In a pane (no `floatWidth`) it fills the block on `surface` with rounded top corners; in an overlay it is `floatWidth` wide and sizes to its content.

## topBar, toolRow and brand

`topBar(t, { content, floating?, id? })` holds one `toolRow({ brand?, leading, trailing, fixed?, id? })`. `brand(t, { name, icon?, id? })` draws the mark in the accent color; leave `icon` out for a name-only brand.

- **Pane**: `fixed: false`. The row wraps and every tool sits at the end. Give buttons their labels directly.
- **Overlay**: `fixed: true`. Brand and `leading` sit at the start, `trailing` at the end, and the free space between drags the overlay. Fit labels first: build `Tool[]` (`{ id, label, labelled: false }`), call `fitLabels(tools, width, order)` with the row's room in px (less `BRAND.width` beside a brand) and `order` as groups of ids to label, most important first, then pass each result's `labelled` to its `button`. A group gets labels only while the row keeps `DRAG_ROOM` free.

## button(t, options)

`label` is required even for icon-only buttons: with `labelled: false` it becomes the tooltip. Other options: `icon`, `trailingIcon`, `spin` (ms of icon spin, for Refresh), `active` (icon in the accent color for an on state such as Pinned), `truncateLabel` (ellipsize in a constrained width), `tooltip`, `style`.

| Style          | Use                                                    |
| -------------- | ------------------------------------------------------ |
| `BUTTON_STYLE` | default; toolbar tools, matching Herdr's Files/Changes |
| `RAISED_STYLE` | secondary action raised from its surroundings          |
| `SOLID_STYLE`  | primary action                                         |
| `DANGER_STYLE` | destructive action                                     |
| `GHOST_STYLE`  | quiet action, filled only on hover                     |

Style colors are theme role names, so a variant is a spread: `{ ...RAISED_STYLE, border: "border" }`.

## togglePill(t, { id, label, lit, icon?, onClick?, tooltip?, style? })

A tab-row toggle that shows or hides something, lit with `LIT_STYLE` while it is shown. Add trailing parts such as a `colorDot` status as children.

## tabBar(t, { id, tabs, onTab, locked? })

`tabs` are `{ id, label, selected }`; each tab's element id is `<id>-<tab id>`. `locked` dims the others and refuses switching, for example while an edit is unsaved.

## Breadcrumbs

- `crumbBand(t, crumbs, id?, overflow?)` lays crumbs root first, inserts the separators and clips. Pass `overflow: { fit, hold? }`, with a `LayoutFit` the view owns, to keep the first and current crumbs when the trail doesn't fit (the current one's label truncates, unless it has its own icon or `truncate: false`) and collapse the others into a "…" menu.
- `crumb(t, { id, label, icon?, current?, onClick?, tooltip?, truncate?, hold? })`: `icon` is an `Element`; mark the last crumb `current`; set `truncate: false` for keys like `#42` that must keep their width.
- `crumbPicker(t, options)` is a crumb whose chevron opens a list of alternatives. It is fully controlled: `open` with `setOpen(open, cx)`, `chosen` (a choice's `key`, else its `name`; omitted means the `any` choice), `pick(key | undefined, cx)`, and `browse(cx)` when the crumb itself is pressed. Choices are `{ name, key?, icon?, color? }`. For a searchable list pass `search: { input, query, context }`: the view owns the `InputState` and keeps `query` in sync; filtering never changes the chosen label.

## titleRow(t, { title, identifier?, icon?, trailing?, id?, trailingId?, decorateTitle?, fit? })

The page title under the crumbs. Build `icon` with `titleIcon(t, path, color?)`; `trailing` holds one control such as a Copy ID `button`. `trailingId` keeps an existing slot id stable.

`decorateTitle` applies interaction to the title slot only, not to the trailing action.

Pass the view's `LayoutFit` as `fit` so a title with less than `TITLE.minWidth` beside the identifier and trailing control drops to its own full-width line. It records widths and calls `cx.notify()` itself.

## recordHeader(t, { id, title, breadcrumbs?, metadata? })

Stacks caller-built breadcrumb and metadata bands around a `titleRow`. Use it above the scrolling body; keep navigation, edits, and copy behavior in the caller.

## panelBody({ hold, content, scrollCap?, id?, contentId?, measure? })

The padded body. Wrap `content` in a scroll region:

- Pane: `paneScrollRegion(id, content, PANEL.padding, handle?)` puts the scrollbar in the right gutter.
- Overlay: `floatScrollRegion(id, maxHeight, content, handle?)` grows to the cap, then scrolls.

A `handle` is a `ScrollHandle` created outside render; for one per record use `RecordScrolls` ([foundations](foundations.md#recordscrolls)). `measure` reports the body's size when it changes.

## panelFooter(t, id, children)

A strip ruled off above, for diagnostics or form actions. Put `div().flex_1()` between groups to push them apart.
