import { describe, expect, test } from "bun:test";
import { nodeOf } from "@wyattjoh/herdr-dev/test/renderer";
import { div } from "gpui-kit";
import { THEME as t } from "../test/theme";
import { inputField } from "./fields";

describe("inputField", () => {
  test("frames an active multiline editor without replacing it", () => {
    const editor = div().id("editor");
    const node = nodeOf(
      inputField(t, {
        id: "field",
        input: editor,
        active: true,
        multiline: true,
        height: 32,
        background: t.surface,
      }),
    );
    expect(node.styles).toMatchObject({ min_h: 32, border_color: t.accent, bg: t.surface });
    expect(node.calls).toContain("items_start");
    expect(node.calls).toContain("cursor_text");
    expect(node.children).toEqual([nodeOf(editor)]);
  });

  test("an empty field is dimmed and inert", () => {
    const node = nodeOf(inputField(t, { id: "disabled" }));
    expect(node.styles).toMatchObject({ border_color: t.border, opacity: 0.45 });
    expect(node.calls).not.toContain("cursor_text");
    expect(node.children).toEqual([]);
  });
});
