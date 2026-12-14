import { svg, type Context, type Element } from "gpui-kit";
import {
  actionMenu,
  brand,
  button,
  BUTTON_STYLE,
  crumb,
  crumbBand,
  crumbPicker,
  DANGER_STYLE,
  GHOST_STYLE,
  HERDR_ICONS,
  letThrough,
  menuPopover,
  panelFooter,
  RAISED_STYLE,
  recordHeader,
  SOLID_STYLE,
  titleIcon,
  toolRow,
  topBar,
  type Theme,
} from "@wyattjoh/herdr-ui";
import { ICONS, BUNDLED, noop } from "./shared";

/**
 * Builds the top bar, breadcrumb trail, and title row above the panel body.
 */
export function chrome(options: {
  t: Theme;
  picker: boolean;
  onPickerOpen(open: boolean, cx: Context): void;
  recordMenu: boolean;
  onRecordMenuOpen(open: boolean, cx: Context): void;
}): Element[] {
  const { t, picker, onPickerOpen, recordMenu, onRecordMenuOpen } = options;
  return [
    topBar(t, {
      floating: false,
      content: toolRow({
        fixed: false,
        brand: brand(t, { icon: ICONS.openInBrowser, name: "Gallery" }),
        leading: [
          button(t, {
            id: "follow",
            label: "Follow agent",
            icon: ICONS.follow,
            labelled: false,
            onClick: noop,
          }),
          button(t, {
            id: "pin",
            label: "Pin",
            style: GHOST_STYLE,
            icon: ICONS.pin,
            labelled: false,
            onClick: noop,
          }),
        ],
        trailing: [
          button(t, {
            id: "gallery-settings",
            label: "Settings",
            icon: HERDR_ICONS.settings,
            labelled: false,
            onClick: noop,
          }),
          button(t, {
            id: "refresh",
            label: "Refresh",
            trailingIcon: BUNDLED.arrowUpDown,
            icon: BUNDLED.refresh,
            spin: 1000,
            onClick: noop,
          }),
          button(t, {
            id: "open",
            label: "Open in browser",
            icon: ICONS.openInBrowser,
            labelled: false,
            onClick: noop,
          }),
        ],
      }),
    }),
    recordHeader(t, {
      id: "gallery-record",
      breadcrumbs: crumbBand(t, [
        crumbPicker(t, {
          id: "repo",
          any: "All repos",
          choices: [
            {
              name: "herdr-ui",
              key: "repo-uuid",
              icon: HERDR_ICONS.gitBranch,
              color: undefined,
            },
          ],
          chosen: "repo-uuid",
          open: picker,
          current: false,
          browse: noop,
          pick: noop,
          setOpen: onPickerOpen,
          hold: letThrough,
        }),
        crumb(t, {
          id: "crumb-home",
          label: "Home",
          icon: svg(BUNDLED.house).size(BUTTON_STYLE.iconSize).flex_none(),
          onClick: noop,
        }),
        crumb(t, { id: "crumb-pr", label: "#42", onClick: noop }),
        crumb(t, { id: "crumb-run", label: "Run #119", current: true, truncate: false }),
      ]),
      title: {
        id: "page-title",
        decorateTitle: (slot) =>
          menuPopover({
            id: "gallery-record-menu",
            anchor: "top_left",
            mouseButton: "right",
            open: recordMenu,
            onOpenChange: onRecordMenuOpen,
            trigger: slot,
            menu: () =>
              actionMenu(t, {
                id: "gallery-record-actions",
                width: 200,
                items: [
                  {
                    id: "gallery-copy-ref",
                    label: "Copy reference",
                    onClick: (cx) => {
                      cx.write_to_clipboard("#42");
                      onRecordMenuOpen(false, cx);
                    },
                  },
                ],
              }),
          }),
        identifier: "#42",
        title: "Extract the shared UI package",
        icon: titleIcon(t, HERDR_ICONS.gitBranch),
        trailingId: "page-title-copy",
        trailing: button(t, {
          id: "copy-id",
          label: "ID",
          icon: ICONS.copy,
          trailingIcon: BUNDLED.pencil,
          tooltip: "Copy ID",
          onClick: noop,
        }),
      },
    }),
  ];
}

/**
 * Builds the gallery panel's diagnostics footer.
 */
export function footer(t: Theme): Element {
  return panelFooter(t, "gallery-footer", [
    button(t, {
      id: "copy-diagnostics",
      label: "Copy Diagnostics",
      trailingIcon: ICONS.copy,
      style: { ...RAISED_STYLE, border: "border" },
      onClick: noop,
    }),
    button(t, { id: "gallery-apply", label: "Apply", style: SOLID_STYLE, onClick: noop }),
    button(t, { id: "gallery-remove", label: "Remove", style: DANGER_STYLE, onClick: noop }),
  ]);
}
