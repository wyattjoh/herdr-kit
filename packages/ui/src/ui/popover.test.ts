import { describe, expect, test } from "bun:test";
import { nodeOf, texts } from "@wyattjoh/herdr-dev/test/renderer";
import { div } from "gpui-kit";
import { menuPopover, menuScrollList } from "./popover";

const menuOptions = () => ({
  id: "picker",
  anchor: "top_left" as const,
  trigger: div().id("trigger").child("Choose"),
  onOpenChange: () => {},
});

describe("menuPopover", () => {
  test("uses the native trigger and skips building content while closed", () => {
    const options = menuOptions();
    const node = nodeOf(
      menuPopover({
        ...options,
        open: false,
        menu: () => {
          throw new Error("closed menu built its content");
        },
      }),
    );
    expect(node.styles).toMatchObject({ id: "picker", anchor: "top_left", open: false });
    expect(node.styles.on_open_change).toBe(options.onOpenChange);
    expect(node.children).toEqual([nodeOf(options.trigger)]);
    expect(nodeOf(options.trigger).click).toBeUndefined();
  });

  test("configures native right click without adding a competing trigger handler", () => {
    const options = menuOptions();
    const node = nodeOf(
      menuPopover({
        ...options,
        mouseButton: "right",
        open: true,
        menu: () => div().id("actions"),
      }),
    );
    expect(node.styles.mouse_button).toBe("right");
    expect(node.styles.on_open_change).toBe(options.onOpenChange);
    expect(nodeOf(options.trigger).click).toBeUndefined();
  });

  test("builds open content once and caps it only when requested", () => {
    let built = 0;
    const content = () => {
      built++;
      return div().child("Menu");
    };
    const open = menuPopover({ ...menuOptions(), open: true, menu: content });
    expect(texts(open)).toEqual(["Choose", "Menu"]);
    expect(built).toBe(1);
    const uncapped = nodeOf(open).children[1];
    expect(uncapped).toMatchObject({ styles: {} });
    const capped = menuPopover({ ...menuOptions(), open: true, menu: content, maxHeight: 240 });
    expect(nodeOf(capped).children[1]).toMatchObject({
      styles: { max_h: 240 },
      calls: expect.arrayContaining(["overflow_y_scrollbar"]),
    });
    expect(built).toBe(2);
  });
});

test("menuScrollList caps the wheel-scrollable rows without changing their order", () => {
  const row = div().child("Second");
  const list = menuScrollList("menu-rows", 96, [div().child("First"), row] as const);
  expect(nodeOf(list).styles).toMatchObject({ id: "menu-rows", max_h: 96 });
  expect(nodeOf(list).calls).toContain("overflow_y_scroll");
  expect(texts(list)).toEqual(["First", "Second"]);
  expect(nodeOf(list).children[1]).toBe(nodeOf(row));
});
