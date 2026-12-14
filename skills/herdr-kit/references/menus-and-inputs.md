# Menus, pickers and form controls

## menuPopover({ id, anchor, open, onOpenChange, trigger, menu, maxHeight?, mouseButton?, focus? })

A controlled menu that floats over the page. The popover handles the trigger's activation, so the trigger carries no toggle handler of its own. `menu` is a function, built only while open. `maxHeight` caps the whole menu with a scrollbar; to keep a search field fixed while the rows scroll, leave it out and put the rows in `menuScrollList(id, maxHeight, rows)` instead.

Build `menu` from:

- `menuPanel(t, width, padding?)`: the surface. It stops presses so an outside-dismiss layer underneath does not close the menu.
- `menuRow(t, { id, label, leading?, trailing?, flyout?, checked?, selected?, disabled?, tooltip?, onClick? })`: `leading` is a styled icon element, `flyout` draws the child-menu arrow, `checked` the checkmark, `selected` the keyboard highlight. `disabled` removes hover and press.
- `menuInput(t, input, context, height?)`: a search field for an `InputState` created outside render; `context` is the key context the view's bindings use.

`actionMenu(t, { id, width, items })` composes a `menuPanel` and ordered `MenuRowOptions`. Use it inline or as popover content; the caller owns actions and dismissal.

For a native row-anchored context menu, set `mouseButton: "right"` on `menuPopover` and pass the existing row as `trigger`. Optional `focus` forwards the native focus handle. The popover anchors to the row, not the pointer; pointer placement and keyboard flyouts are caller-owned.

## Menu sizing

`MENU` is the Tasks Task menu: eight rows, 220px wide, 240px flyouts. For another shape call `menuMetrics({ rows, width, … })`, which derives the parent height and the child's visible-row budget.

- `choicesHeight(metrics, count)` gives a choice list its definite height (at least one row, capped at the budget); without one an intrinsic popover collapses the list.
- `flyoutTop(metrics, rowIndex, count, searchable)` is a child flyout's top inset. It keeps the child inside the parent's height so native edge-fitting never moves the parent under the pointer, which would cycle hover-open and close.

## Pickers

A breadcrumb that switches between records is `crumbPicker` ([chrome](chrome.md#breadcrumbs)); it already uses these menu pieces.

## inputField(t, { id, input?, height?, paddingX?, radius?, background?, active?, multiline? })

Frames a native `Input` or `Textarea` element without owning its value, focus or key bindings. Pass `active` while editing to highlight the border and `multiline` for an editor that grows; leaving out `input` draws an inert field.

## switchControl(t, { id, label, checked, onChange? })

An accent switch backed by the native one. `label` is the accessible name and is not drawn, so place visible text beside it. Without `onChange` it is disabled.
