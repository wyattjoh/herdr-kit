---
name: herdr-kit
description: Builds Herdr mod screens from the @wyattjoh/herdr-ui components (frame, top bar, breadcrumbs, cards, chips, menus, state blocks, pending overlay, icons) and tests them with @wyattjoh/herdr-dev. Use when writing or reviewing a mod view that imports @wyattjoh/herdr-ui, when choosing which component fits a panel, pane or overlay region, when wiring the package's icons into a mod build, or when testing such a view with the herdr-dev renderer.
---

# herdr-kit components

A mod screen built from `@wyattjoh/herdr-ui` should look and behave like the Tasks panel: each region comes from the package component for its job, colors come from theme roles, and the mod bundles, typechecks and loads in Herdr.

## Done when

- Every region uses the component the table below names for its job. Hand-written GPUI covers only what no component does, and takes its sizes from the package tokens (`PANEL`, `CARD`, `TEXT`, `ROW`…) rather than literals.
- Element ids are unique and stable across renders: each is a domain id namespaced by its region (`runs-passed`, `run-42`), never the index of data that can reorder.
- The bundle marks `gpui-kit`, `gpui-base` and `herdr` external, only the build script imports `@wyattjoh/herdr-ui/assets`, and the mod typechecks against Herdr's `~/.config/herdr-app/gpui-kit.d.ts` and `herdr.d.ts`.
- Tests render through `@wyattjoh/herdr-dev/test/renderer` and pass, and the staged mod passes `bunx herdr-check <stage-home> <mod>`.

## Rules every component shares

- **Theme.** Read `theme() as Theme` once per `render` and pass it first to every element function. Map domain states to tones with `toneMap({ running: "active", … })`. Options disagree on whether they take a tone, a theme role or a color; [foundations](references/foundations.md#tones-roles-and-colors) lists which.
- **Controlled state.** Components hold no state. The view keeps open, selected and applied flags, passes them in (the one exception: `crumbBand`'s "…" menu keeps its open flag in the view's `LayoutFit`), and its handlers change them and call `cx.notify()`. Create `InputState`, `ScrollHandle`, `PendingReveal` and `LayoutFit` in `init` or another non-render path.
- **Inert by omission.** Leaving out `onClick` (or `onChange`) makes `button`, `listRow`, `menuRow`, `crumb`, `toggleChip`, `togglePill` and `switchControl` inert, so pass a handler only when the action is available.
- **Pane or floating overlay.** Decide once per mod and thread the choice through:

  | Setting                 | Pane                             | Floating overlay                                            |
  | ----------------------- | -------------------------------- | ----------------------------------------------------------- |
  | `panelFrame` floatWidth | omitted                          | the overlay's width                                         |
  | `topBar` floating       | `false`                          | `true`                                                      |
  | `toolRow` fixed         | `false`: wraps, tools at the end | `true`: one line, labels fitted with `fitLabels`            |
  | `panelBody` scrollCap   | omitted                          | the body's height cap                                       |
  | `hold`                  | `letThrough`                     | `stopPress`: Herdr drags the overlay by any unstopped press |
  | Scrolling               | `paneScrollRegion`               | `floatScrollRegion`                                         |

- **Icons.** The folder name passed to `panelIcons` / `bundledIconPaths` must be the folder the build copies into with `copyIcons` and `copyNotices`. `HERDR_ICONS` are referenced, never copied.

## Which component

| Job                                                       | Components                                                                                                        | Reference                                          |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Root, top bar, brand, toolbar buttons, tabs, toggle pills | `panelFrame`, `topBar`, `toolRow`, `brand`, `button` + styles, `fitLabels`, `tabBar`, `togglePill`                | [chrome](references/chrome.md)                     |
| Breadcrumbs and the page title                            | `crumbBand`, `crumb`, `crumbPicker`, `titleRow`, `titleIcon`                                                      | [chrome](references/chrome.md)                     |
| Body, scrolling, footer                                   | `panelBody`, `paneScrollRegion`, `floatScrollRegion`, `panelFooter`                                               | [chrome](references/chrome.md)                     |
| Lists of records                                          | `cardSection`, `cardHeader`, `card`, `listRow`, `groupBlock`, `statusMark`, `progressBar`                         | [content](references/content.md)                   |
| Other card content                                        | `cardRow`, `staticRow`, `cardItem`, `cardBody`, `cardNote`, `metadataGrid`, `documentCard`                        | [content](references/content.md)                   |
| Badges                                                    | `labelChip`, `toggleChip`, `countChip`, `chipRow`, `colorDot`                                                     | [content](references/content.md)                   |
| Empty, error and loading                                  | `emptyState`, `errorState`, `loadingState`, `toneLine`, `skeletonRows`, `pendingOverlay`                          | [content](references/content.md)                   |
| Menus, pickers, form controls                             | `menuPopover`, `flyoutMenu`, `menuPanel`, `menuRow`, `menuInput`, `menuScrollList`, `inputField`, `switchControl` | [menus and inputs](references/menus-and-inputs.md) |
| Tokens, tones, colors, icons, scroll handles, tests       | `PANEL`…, `TONES`, `darken`, `tint`, `panelIcons`, `RecordScrolls`, the test renderer                             | [foundations](references/foundations.md)           |

Read a region's reference before building it. Every option is documented in the JSDoc of the package source (`node_modules/@wyattjoh/herdr-ui/src/ui/*.ts`, or `packages/ui/src/` inside herdr-kit), and `packages/ui/examples/gallery` shows how to compose components in a mod.

## Entry points

- `@wyattjoh/herdr-ui`: mod code; everything below plus the element functions.
- `@wyattjoh/herdr-ui/pure`: tokens, tones, color helpers, icon paths, toolbar fitting, menu metrics, `PendingReveal`, `LayoutFit`, `RecordScrolls`. It imports no gpui module, so tests and Bun-side code use it.
- `@wyattjoh/herdr-ui/assets`: build scripts only, since it uses `node:fs`.

## Missing pieces

Compose what the package lacks inside the mod from existing components and tokens. Adding a component to herdr-ui is contributor work under the herdr-kit `AGENTS.md` (Tasks parity, domain-neutral options, JSDoc on every export); take it on when the user asks for it.
