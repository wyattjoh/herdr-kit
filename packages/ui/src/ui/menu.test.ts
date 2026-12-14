import { describe, expect, test } from "bun:test";
import { byId, nodeOf, walk } from "@wyattjoh/herdr-dev/test/renderer";
import { THEME as t } from "../test/theme";
import { div } from "gpui-kit";
import { HERDR_ICONS } from "../icons";
import { MENU } from "../menu-metrics";
import { MENU_ROW_STYLE } from "../tokens";
import { actionMenu, flyoutMenu, menuPanel, menuRow, type FlyoutMenuOptions } from "./menu";

test("actionMenu keeps order and delegates enabled and disabled rows to menuRow", () => {
  const root = nodeOf(
    actionMenu(t, {
      id: "actions",
      width: 220,
      items: [
        { id: "move", label: "Move", onClick: () => {} },
        { id: "archive", label: "Archive", disabled: true, onClick: () => {} },
      ],
    }),
  );
  expect(root.styles.id).toBe("actions");
  expect(root.children.map((row) => row.styles.id)).toEqual(["move", "archive"]);
  expect(byId(root, "move")?.click).toBeDefined();
  expect(byId(root, "archive")?.click).toBeUndefined();
});

describe("flyoutMenu", () => {
  const options = (activeId: string | undefined): FlyoutMenuOptions => ({
    id: "actions",
    items: [
      { id: "copy", label: "Copy", onClick: () => {} },
      {
        id: "move",
        label: "Move",
        submenu: () => ({ rows: [div().id("target").h(MENU.row)] }),
      },
      {
        id: "assign",
        label: "Assign",
        submenu: () => ({
          header: div().id("search"),
          rows: Array.from({ length: 20 }, (_, i) => div().id(`choice-${i}`).h(MENU.row)),
        }),
      },
      { id: "locked", label: "Locked", disabled: true, submenu: () => ({ rows: [] }) },
      { id: "note", label: "Note" },
    ],
    activeId,
    onActiveChange: () => {},
  });

  test("requests the same opener for hover and click, and ignores pointer exits", () => {
    const changes: (string | undefined)[] = [];
    const ctx = { stop_propagation: () => {} } as never;
    const onActiveChange = (id: string | undefined) => changes.push(id);
    const closed = flyoutMenu(t, { ...options(undefined), onActiveChange });

    byId(closed, "move")?.hoverChange?.(true, ctx);
    byId(closed, "move")?.click?.(undefined, ctx);
    expect(changes).toEqual(["move", "move"]);

    const open = flyoutMenu(t, { ...options("move"), onActiveChange });
    const parentRow = byId(open, "move");
    expect(parentRow?.styles.selected).toBe(true);
    parentRow?.hoverChange?.(false, ctx); // crossing to the child
    parentRow?.hoverChange?.(true, ctx); // returning from the child
    expect(changes).toEqual(["move", "move"]);

    expect(byId(open, "locked")?.hoverChange).toBeUndefined();
    expect(byId(open, "locked")?.click).toBeUndefined();
    expect(byId(open, "note")?.hoverChange).toBeUndefined();
    byId(open, "assign")?.hoverChange?.(true, ctx);
    byId(open, "copy")?.hoverChange?.(true, ctx);
    expect(changes).toEqual(["move", "move", "assign", undefined]);
    expect(byId(flyoutMenu(t, options("locked")), "actions-child")).toBeUndefined();
  });

  test("keeps the parent and popup bounds stable as a short or tall child opens", () => {
    const closed = nodeOf(flyoutMenu(t, options(undefined)));
    const short = nodeOf(flyoutMenu(t, options("move")));
    const tall = nodeOf(flyoutMenu(t, options("assign")));
    expect(closed.styles).toMatchObject({
      w: MENU.width + MENU.gap + MENU.flyoutWidth,
      h: MENU.padding * 2 + 5 * MENU.row,
      gap: MENU.gap,
    });
    expect(short.styles).toEqual(closed.styles);
    expect(tall.styles).toEqual(closed.styles);
    for (const root of [closed, short, tall]) {
      expect(root.children[0]).toMatchObject({
        styles: { id: "actions-parent", w: MENU.width, h: MENU.padding * 2 + 5 * MENU.row },
      });
    }
    expect(closed.children).toHaveLength(1);
    expect(short.children[1]).toMatchObject({
      children: [{ styles: { id: "actions-child", w: MENU.flyoutWidth } }],
    });
    expect(short.children[1]).toMatchObject({ styles: { pt: MENU.row } });
    expect(byId(short, "target")).toBeDefined();
    expect(tall.children[1]).toMatchObject({ styles: { pt: 2 * MENU.row - MENU.inputHeight } });
    const child = byId(tall, "actions-child");
    expect(child?.calls.filter((call) => call === "on_mouse_down")).toHaveLength(2);
    expect(child?.children[0]).toMatchObject({ styles: { h: MENU.inputHeight } });
    expect(byId(tall, "actions-choices")?.styles).toMatchObject({ h: 3 * MENU.row });
    expect(byId(tall, "actions-choices")?.calls).toContain("overflow_y_scroll");
    expect(byId(tall, "choice-19")).toBeDefined();
    expect(byId(tall, "target")).toBeUndefined();
  });

  test("reserves a full choice below a header without building a closed child", () => {
    let builds = 0;
    const single: FlyoutMenuOptions = {
      ...options(undefined),
      items: [
        {
          id: "searchable",
          label: "Search",
          submenu: () => {
            builds++;
            return { header: div(), rows: [div().h(MENU.row)] };
          },
        },
      ],
    };
    const closed = nodeOf(flyoutMenu(t, single));
    expect(builds).toBe(0);
    const open = nodeOf(flyoutMenu(t, { ...single, activeId: "searchable" }));
    expect(builds).toBe(1);
    expect(open.styles).toEqual(closed.styles);
    expect(open.styles.h).toBe(MENU.padding * 2 + MENU.inputHeight + MENU.row);
    expect(byId(open, "actions-choices")?.styles.h).toBe(MENU.row);
  });
});

describe("menuPanel", () => {
  test("a menu panel stops presses", () => {
    expect(nodeOf(menuPanel(t, 220)).calls.filter((call) => call === "on_mouse_down")).toHaveLength(
      2,
    );
  });
});

describe("menuRow", () => {
  test("matches the compact menu row and draws its optional affordances", () => {
    let pressed = 0;
    let stopped = 0;
    const row = menuRow(t, {
      id: "task-menu-status",
      label: "Status",
      leading: div().id("leading-icon").child("icon"),
      flyout: true,
      checked: true,
      selected: true,
      onClick: () => pressed++,
    });
    const node = nodeOf(row);
    expect(node.styles).toMatchObject({
      id: "task-menu-status",
      h: MENU.row,
      px: MENU_ROW_STYLE.paddingX,
      gap: MENU_ROW_STYLE.gap,
      rounded: MENU_ROW_STYLE.radius,
      text_size: MENU_ROW_STYLE.textSize,
      text_color: t.foreground,
      bg: t.selected,
      selected: true,
      disabled: false,
    });
    expect(node.hoverStyles).toEqual({ bg: t.hover });
    expect(byId(row, "leading-icon")).toBeDefined();
    expect(
      walk(row)
        .filter((child) => child.kind === "svg")
        .map((child) => child.styles.asset),
    ).toEqual([HERDR_ICONS.chevronRight, HERDR_ICONS.check]);
    node.click!(undefined, { stop_propagation: () => stopped++ } as never);
    expect(pressed).toBe(1);
    expect(stopped).toBe(1);
  });

  test("places trailing content between the label and the row's affordances", () => {
    const row = nodeOf(
      menuRow(t, {
        id: "scope",
        label: "Project",
        trailing: div().id("override").child("Override"),
        flyout: true,
        checked: true,
        onClick: () => {},
      }),
    );
    expect(
      row.children.map((child) =>
        typeof child === "string" ? child : (child.styles.id ?? child.styles.asset),
      ),
    ).toEqual([undefined, "override", HERDR_ICONS.chevronRight, HERDR_ICONS.check]);
  });

  test("a disabled row stays inert and dimmed", () => {
    const row = nodeOf(
      menuRow(t, {
        id: "task-menu-locked",
        label: "Unavailable",
        disabled: true,
        onClick: () => {},
      }),
    );
    expect(row.styles).toMatchObject({ text_color: t.dim, disabled: true });
    expect(row.calls).not.toContain("cursor_pointer");
    expect(row.hoverStyles).toEqual({});
    expect(row.click).toBeUndefined();
  });

  test("a row without a handler is inert", () => {
    const row = nodeOf(menuRow(t, { id: "menu-note", label: "Note" }));
    expect(row.styles).toMatchObject({ text_color: t.dim, disabled: true });
    expect(row.click).toBeUndefined();
  });
});
