# @wyattjoh/herdr-ui

The Tasks Herdr panel's visual system as reusable, domain-neutral pieces for [Herdr](https://herdr.dev) mods: theme tokens and tones, the panel button and toolbar fitting, the frame and top bar, breadcrumbs and the title row, listing cards with collapsible groups and static rows, label, toggle and count chips, the tab-row toggle pill, tabs, the menu surface, scroll regions, empty/error/loading blocks, a pending overlay with a staggered reveal, and icons.

## Install

```sh
bun add @wyattjoh/herdr-ui
```

The package ships TypeScript sources and has no runtime dependencies. Its element functions import `gpui-kit`, `gpui-base` and `herdr`, which Herdr provides at runtime, so bundle the mod with Bun and keep all three external:

```sh
bun build src/main.ts --outfile <stage>/mods/<mod>/main.js --format esm --target bun \
  --external gpui-kit --external gpui-base --external herdr
```

Typecheck the mod against the declarations Herdr writes into its home (`~/.config/herdr-app/gpui-kit.d.ts` and `herdr.d.ts`), as the consumers already do.

## Entry points

| Import                      | Holds                                                                                                                | Imports gpui-kit or herdr                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `@wyattjoh/herdr-ui`        | everything below plus the element functions                                                                          | yes, for mod bundles                           |
| `@wyattjoh/herdr-ui/pure`   | tokens, tones, color helpers, button style and label fitting, menu metrics, icon paths, `LayoutFit`, `RecordScrolls` | no: safe in tests and a Bun-side `tsc`         |
| `@wyattjoh/herdr-ui/assets` | `copyIcons` and `copyNotices`, for build scripts                                                                     | no, uses `node:fs`; never import it from a mod |

## Icons

Herdr resolves `svg()` paths against its home, so a bundled icon lives at `mods/<mod folder>/<file>`. Copy the icons into the staged folder from the build script, and build paths from the same folder name:

```ts
// scripts/build.ts
import { copyIcons, copyNotices } from "@wyattjoh/herdr-ui/assets";
const modDir = join(stage, "mods", "my-panel");
await copyIcons(modDir);
await copyNotices(modDir);

// src/main.ts
import { panelIcons } from "@wyattjoh/herdr-ui";
const ICONS = panelIcons("my-panel"); // ICONS.openInBrowser === "mods/my-panel/globe.svg"
```

`panelIcons` maps the Tasks panel's control roles; `bundledIconPaths("my-panel")` gives every bundled icon by name, including `tag` and `refresh`. `HERDR_ICONS` names icons Herdr ships with its own mods (`mods/workspace-chrome/…`, `mods/files/…`); those are referenced, never copied. `copyNotices` stages `LICENSE`, `NOTICE.md` and all `licenses/*.txt` files beside the mod while preserving the notice's relative links.

## Consumer options

`brand` accepts an optional `icon`; omit it for a name-only brand with no icon element or icon gap. `crumbPicker` uses each option's `key` for row ids, selection and `pick`; if omitted, it falls back to `name`. Its optional `search` accepts a caller-owned `InputState`, query and key context; search filters rows case-insensitively without changing the selected crumb. The picker shows up to 12 32px rows in a 320px-wide menu, with its search field fixed above the scrolling choices. Its choice `icon` and `color`, and the picker's `chosen` value, may also be omitted (no icon, muted icon color, and the "any" choice). `labelChip` and `toggleChip` accept an optional `color`; omitting it uses the muted icon color or draws no dot. `panelFrame`'s `floatWidth` and `panelBody`'s `scrollCap` may be omitted for a pane. `topBar`'s `floating` and `toolRow`'s `fixed` default to `false`. `fitLabels` retains its required positional width argument; for a wrapping pane, pass its tools directly instead of calling it. Explicit `undefined` remains equivalent to omission for optional option-bag fields. `titleRow` accepts `trailingId` to preserve an existing slot identity such as `page-title-copy`. `panelBody` accepts a separate `contentId` and an optional `measure({ width, height })` callback on the outer body. `button` accepts `spin` in milliseconds and an opt-in `truncateLabel` for a constrained, ellipsized label. `toneMap` includes the `accent` tone for the host theme's accent role. `stateBlock` accepts an optional root `id`; `errorState` accepts a tone and defaults to `danger`.

For board-style sections, use `groupedList` with caller-owned groups, fold state, and counts. `recordHeader` combines optional breadcrumb and metadata bands with `titleRow`; `decorateTitle` adds interaction without changing trailing controls. `actionMenu` renders ordered menu rows inline or inside `menuPopover`. Set `mouseButton: "right"` for a native row-anchored context menu and optionally pass a `focus` handle. Use `flyoutMenu` as the popup content for a Tasks-style submenu that opens alongside its parent on hover or click. The caller supplies the active row ID, handles keyboard input and actions, and clears the active row on dismissal. When there is an enabled submenu opener, the component reserves space to the right and keeps the popup's width and height fixed as the submenu opens. Pointer placement is separate.

## Narrow widths

`metadataGrid` wraps its cells by itself, keeping each at least `METADATA_GRID.minCellWidth` (110 px) wide. `titleRow` and `crumbBand` need measured widths to reflow, which they record in a `LayoutFit` created once per view; they call `cx.notify()` when a width changes.

```ts
private fit = new LayoutFit();

render() {
  return recordHeader(t, {
    id: "record",
    breadcrumbs: crumbBand(t, crumbs, "breadcrumb", { fit: this.fit, hold }),
    title: { identifier, title, trailing, fit: this.fit },
  });
}
```

With `fit`, a title with less than `TITLE.minWidth` (160 px) beside the identifier and trailing control takes its own full-width line under them. A breadcrumb trail that doesn't fit keeps its first crumb and the current one (the last marked `current`) and collapses the rest into a "…" crumb that opens a menu of them. The current crumb's label then truncates to fit, so a picker's chevron stays in view; a crumb with its own icon or `truncate: false` keeps its width. Without `fit`, the title stays inline and the band only clips.

## Pending overlay

`pendingOverlay` keeps the current content on screen while the next page loads: faded to `dim` (default 0.3) under a scrim, with a spinner and an optional `label`. `revealRows` then fades the new rows in one after another. A `PendingReveal`, created once per view, holds the state. Pass an optional delay in milliseconds to `start(cx, delay)` to keep the content at full opacity and suppress both scrim and spinner until that much time has elapsed. The overlay appears only if the load is still active; fast completions never flash it. The default (`0`) retains immediate behavior. Use `pending` for in-flight state and `showingOverlay` for overlay visibility:

```ts
init(_props, cx) {
  this.reveal = new PendingReveal();
}

load(page, cx) {
  this.reveal.start(cx, 150);
  cx.spawn(async (cx) => {
    this.rows = await fetchPage(page);
    this.reveal.finish(cx); // finish(cx, false) on failure: no reveal, old rows come back
  });
}

render() {
  const t = theme() as Theme;
  return pendingOverlay(t, {
    id: "issues",
    pending: this.reveal.showingOverlay,
    label: "Fetching page 2",
    content: v_flex().gap(6).children(revealRows(this.reveal, "issue", this.rows.map(row))),
  });
}
```

The knobs are `spinner` (`"braille"` text frames or Herdr's `"ring"` icon), `scrim` (default `true`) and `dim` on the overlay, and `stagger` and `duration` in ms on `revealRows`. The overlay fills its flex-column parent's remaining height. Defaults live in `PENDING`.

## Example

```ts
import { View } from "gpui-kit";
import { theme } from "herdr";
import {
  button,
  card,
  cardHeader,
  cardSection,
  groupBlock,
  listRow,
  panelFrame,
  panelIcons,
  toneMap,
  type Theme,
} from "@wyattjoh/herdr-ui";

const ICONS = panelIcons("my-panel");
const tone = toneMap({ running: "active", passed: "success", failed: "danger" });

export default class Panel extends View {
  render() {
    const t = theme() as Theme;
    return panelFrame(t, "my-panel").child(
      cardSection(
        cardHeader(t, "runs-header", "Runs"),
        card(t, "runs").child(
          groupBlock(t, "runs", {
            id: "runs-passed",
            label: "Passed",
            tone: tone("passed"),
            count: 1,
            rows: [listRow(t, { id: "run-1", label: "#1", title: "Build", onClick: () => {} })],
            rowHeight: 34,
            open: true,
            first: true,
            last: true,
            toggle: () => {},
          }),
        ),
      ),
    );
  }
}
```

[examples/gallery/main.ts](examples/gallery/main.ts) shows how to compose the package's components in a mod.

## Development

In the `herdr-kit` workspace, run `bun run --filter @wyattjoh/herdr-ui check:fast` for the local typecheck, tests, and package checks. `bun run --filter @wyattjoh/herdr-ui check:native` runs the Herdr-dependent typecheck and gallery check through `@wyattjoh/herdr-dev`. From the repository root, `bun run check` runs the full workspace gate. See the [herdr-kit development guide](https://github.com/wyattjoh/herdr-kit/blob/main/CLAUDE.md).
