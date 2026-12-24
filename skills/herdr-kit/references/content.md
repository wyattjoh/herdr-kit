# Content: cards, rows, chips, documents, states

## Sections and cards

`cardSection(cardHeader(t, id, name, open?), card(t, id).child(…))` is one titled block. Passing `open` to `cardHeader` draws a fold chevron; attach the press that toggles it yourself.

Inside a `card`, pick by what the content is:

| Content                                       | Component                                             |
| --------------------------------------------- | ----------------------------------------------------- |
| a record (mark, key, title, trailing parts)   | `listRow`                                             |
| records grouped by state, collapsible         | `groupedList` holding `listRow`s                      |
| a custom clickable row                        | `cardRow(t, id, hover?, first?)`, then set its height |
| a row whose buttons, not the row, are targets | `staticRow(t, id, first?)`                            |
| a multi-line item such as a comment           | `cardItem(t, id, first?)`                             |
| free content, padded                          | `cardBody()`                                          |
| an empty card or a "12 more." footer          | `cardNote(t, text)`                                   |

In a card without groups, pass `first: true` to the first row so it skips the top rule and rounds its hover into the card's corners.

### listRow(t, { id, title, mark?, label?, titleRole?, trailing?, height?, tooltip?, first?, onClick? })

`mark` is usually `statusMark(t, icon, role, tooltip?)` (a tooltip needs this helper, since an `svg` cannot carry one). `label` is the muted key before the title. `titleRole` dims a canceled row (`"dim"`). `trailing` holds `chipRow([...])`, `rowNote(t, text)` or `progressBar(t, { done, total, tone?, empty? })`, whose fixed width lines bars up down the list. Height defaults to `ROW.list`; without `onClick` the row is static.

### groupedList(t, { id, header, groups, empty? })

Pass ordered groups with stable IDs, caller-owned `open` and `toggle`, row elements, and display counts (which may exceed loaded rows). The list supplies card framing and first/last styling; it does not decide grouping or load more rows.

### groupBlock(t, motionScope, { id, label, tone, count, rows, rowHeight, open, first, last, toggle, measure? })

A collapsible band whose body animates to `rows.length × rowHeight`, so `rowHeight` must equal every row's real height (`ROW.list` for default `listRow`s, `ROW.compact` for compact ones). Mark the card's first group `first` and its last `last`. `tone` is a theme role, such as a `toneMap` result. `motionScope` must differ between retained screens whose groups animate to different heights, because native motion is sampled before parent id scopes apply.

## Chips

- `labelChip(t, { id, label, icon?, color?, tone?, plain?, caption? })`: a read-only label. `tone` here is a `Color` (`role(t, …)`); `color` tints only the icon; `plain` drops the fill for a bare text tag.
- `toggleChip(t, { id, label, applied, pending?, color?, caption?, onClick? })`: applies or removes a label. `applied` fills it, otherwise it is outlined; `pending` adds an ellipsis and makes it inert while the change is in flight; `color` draws a dot.
- `countChip({ id, count, icon, color, tooltip })`: an icon and number over a tint of `color`, like Blocked and Blocking. It takes no theme.
- `chipRow(chips)` shrinks and clips instead of widening its row; `colorDot(color, size?)` is a bare dot.

## Detail headers and documents

- `metadataGrid(t, { id, cells, decorateSlot? })`: labeled values separated by rules, wrapping onto more lines before a cell gets narrower than `METADATA_GRID.minCellWidth` (110 px). A cell is `{ id, label, value, leading?, tooltip?, enabled?, wrap?, elementId?, slotId? }`; values truncate with the full text in the tooltip. Make a cell editable by wrapping it in a `menuPopover` through `wrap`; `enabled: false` dims a value that cannot be edited now.
- `documentCard(t, { id, text, open, toggle, previewHeight, surface, title?, empty? })`: markdown collapsed to a faded preview. `previewHeight` is `DOCUMENT.previewViewportRatio` × the window height for Tasks parity; `surface` is the paint behind the card, `t.surface` in a pane and `t.popover` in an overlay.

## Empty, error and loading

| Situation                                 | Use                                                                                     |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| nothing yet, with a way to get something  | `emptyState(t, { title, detail?, action? })`                                            |
| a failure, with a Retry or Sign in action | `errorState(t, { title, detail?, action?, tone? })` (tone defaults to `danger`)         |
| first load, nothing to show               | `loadingState(t, title?, detail?)`, or `skeletonRows(t, idPrefix, count)` inside a card |
| reload while the current content stays    | `pendingOverlay` with `revealRows` and a `PendingReveal`                                |
| any of these inside a card                | `compactStateBlock(t, options)`                                                         |
| a one-line warning or notice              | `toneLine(t, tone, text, tooltip?, { wrap? })`                                          |

`action` is an `Element`, usually a `button`. A `toneLine` tooltip also turns on truncation unless `wrap` is set.

### pendingOverlay and revealRows

Create `this.reveal = new PendingReveal()` once per view. Call `reveal.start(cx)` when a load begins and `reveal.finish(cx)` when its data has landed, or `finish(cx, false)` on failure to bring the old rows back without a reveal. Pass `start(cx, delayMs)` to keep the previous content at full opacity and suppress the scrim and spinner until the minimum wait expires (for example, `start(cx, 150)`). Fast completion never shows the overlay. Use `reveal.pending` to track an in-flight load and `reveal.showingOverlay` as `pendingOverlay`'s visibility flag; omitted or zero delay shows immediately. In render:

```ts
pendingOverlay(t, {
  id: "issues",
  pending: this.reveal.showingOverlay,
  label: "Fetching page 2",
  content: v_flex()
    .gap(6)
    .children(revealRows(this.reveal, "issue", this.rows.map(row))),
});
```

The overlay fills the remaining height of a flex-column parent. Knobs: `spinner` (`"braille"` or Herdr's `"ring"`), `scrim`, `dim` on the overlay; `stagger` and `duration` (ms) on `revealRows`. Defaults live in `PENDING`.
