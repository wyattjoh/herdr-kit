# Foundations: tokens, tones, colors, icons, scroll handles, tests

## Tokens

Size hand-written elements from these, so they keep Tasks parity when the package changes:

| Token                                                                            | Holds                                                              |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `PANEL`                                                                          | panel padding, bar padding, frame radius, content and section gaps |
| `TEXT`                                                                           | text sizes: `title`, `body`, `label`, `caption`                    |
| `ROW`                                                                            | fixed row heights: `list` (34), `compact` (32)                     |
| `CARD`, `CHIP`, `TAB`, `TITLE`, `CRUMB`                                          | each component's geometry                                          |
| `PICKER`, `MENU`, `MENU_SURFACE`, `MENU_ROW_STYLE`                               | menu and picker geometry                                           |
| `PROGRESS`, `SKELETON`, `METADATA_GRID`, `DOCUMENT`, `STATE`, `PENDING`, `BRAND` | the remaining components                                           |
| `FOLD_MOTION`                                                                    | the group fold's duration and easing                               |
| `TOOL_GAP`, `DRAG_ROOM`, `CHAR_WIDTH_RATIO`                                      | toolbar spacing and label-width estimates                          |

## Tones, roles and colors

`TONES` maps each domain-neutral tone to the theme role Tasks uses: `neutral` (dim), `info` (blue), `active` (amber `working`), `success` (green), `danger` (red), `warning` (yellow), `accent`, `muted`. `toneMap({ state: tone })` returns a function from a domain state to its theme role, and `role(t, roleName)` resolves a role to its color.

Options take one of three kinds of value:

| Kind                               | Options                                                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Tone` name (`"danger"`)           | `errorState` `tone`, `toneLine` `tone`                                                                    |
| theme role (`toneMap` result)      | `groupBlock` `tone`, `statusMark` role, `progressBar` `tone`, `listRow` `titleRole`, `ButtonStyle` colors |
| `Color` (`t.accent`, `role(t, …)`) | `labelChip` `tone`, `countChip` `color`, `colorDot`, `documentCard` `surface`                             |

Data colors a user picked (a label's `#rrggbb`) go in the `color` option of `labelChip`, `toggleChip`, picker choices and `titleIcon`. Every color must be a concrete hex from the theme or data; a bare name such as `"green"` throws in the host and in the test renderer.

Helpers from `/pure`: `darken(color, amount)`, `tint(color, "1f")` (a translucent copy for a background behind same-colored ink), `opaqueOver(canvas, surface)` (the opaque paint a translucent color shows), `hexColor(color)`.

## Icons and assets

- `panelIcons(modFolder)`: icons by control role (`copy`, `openInBrowser`, `back`, `pin`, `search`, `groupOpen`, `spinner`…), mixing bundled and Herdr icons.
- `bundledIconPaths(modFolder)`: every bundled icon by name (`BUNDLED_ICONS`), as `mods/<modFolder>/<file>`.
- `HERDR_ICONS`: icons Herdr ships in its own mods; referenced only.

The build script stages them, because Herdr resolves `svg()` paths against its home and ignores symlinks:

```ts
import { copyIcons, copyNotices } from "@wyattjoh/herdr-ui/assets";
const modDir = join(stage, "mods", "my-panel");
await copyIcons(modDir); // or copyIcons(modDir, ["globe", "copy"])
await copyNotices(modDir); // LICENSE, NOTICE.md and licenses/*.txt, required with bundled icons
```

## Hold

`hold` options (`panelBody`, `crumb`, `crumbPicker`) take `letThrough` in a pane, so a click still focuses the pane, and `stopPress` in a floating overlay, so pressing a control does not start a drag.

## RecordScrolls

Keeps one stable `ScrollHandle` per record id when the view navigates between records. In render, `scrolls.get(id)` returns the handle, or `undefined` the first time while it queues the id. When `scrolls.waiting` is true, schedule a task outside render that calls `scrolls.flush(() => ScrollHandle.new())` and notifies if it returns true. Call `reset()` when the navigation target or followed agent changes.

## Tests

Preload the renderer with `preload = ["@wyattjoh/herdr-dev/test/renderer"]` in the mod's `bunfig.toml`; it mocks `gpui-kit`, `gpui-base` and `herdr`. Call `useRenderer({ herdr })` with a `HerdrFixture` to set theme and host responses, then assert on the recorded tree with `byId`, `texts` and `walk`. Assert ids and text, not style chains, so tests survive token changes. The herdr-dev README documents the fixture fields and host helpers.
