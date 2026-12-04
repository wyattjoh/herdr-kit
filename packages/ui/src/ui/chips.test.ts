import { describe, expect, test } from "bun:test";
import { nodeOf, texts, walk } from "@wyattjoh/herdr-dev/test/renderer";
import { THEME as t } from "../test/theme";
import { colorDot, countChip, labelChip, toggleChip } from "./chips";

const visibleTree = (element: unknown) =>
  walk(element).map(({ kind, children, styles, calls, hoverStyles }) => ({
    kind,
    children: children.map((child) => (typeof child === "string" ? child : child.kind)),
    styles,
    calls,
    hoverStyles,
  }));

describe("chips", () => {
  test("a dot is a non-shrinking circle in the supplied color", () => {
    const node = nodeOf(colorDot(t.ansi1, 10));
    expect(node.styles).toMatchObject({ size: 10, rounded: 5, bg: t.ansi1 });
    expect(node.calls).toContain("flex_none");
  });
  test("a text tag needs no icon or chip fill", () => {
    const node = nodeOf(
      labelChip(t, { id: "default", label: "Default", tone: t.accent, plain: true }),
    );
    expect(node.styles).toMatchObject({ text_color: t.accent, tooltip: "Default" });
    expect(node.styles.bg).toBeUndefined();
    expect(node.children).toEqual(["Default"]);
  });
  test("a toned chip colors its foreground but allows a separate icon color", () => {
    const chip = labelChip(t, { id: "release", label: "Release", icon: "tag.svg", tone: t.accent });
    const override = labelChip(t, {
      id: "release",
      label: "Release",
      icon: "tag.svg",
      tone: t.accent,
      color: t.ansi1,
    });
    expect(nodeOf(chip).styles.text_color).toBe(t.accent);
    expect(walk(chip).find((node) => node.kind === "svg")?.styles.text_color).toBe(t.accent);
    expect(walk(override).find((node) => node.kind === "svg")?.styles.text_color).toBe(t.ansi1);
  });
  test("a count chip tints its background", () => {
    expect(
      nodeOf(countChip({ id: "b", count: 2, icon: "x.svg", color: "#ff0000", tooltip: "2" })).styles
        .bg,
    ).toBe("#ff00001f");
    const omittedColor = labelChip(t, { id: "l", label: "bug", icon: "tag.svg" });
    const explicitUndefined = labelChip(t, {
      id: "l",
      label: "bug",
      icon: "tag.svg",
      color: undefined,
    });
    expect(visibleTree(omittedColor)).toEqual(visibleTree(explicitUndefined));
    expect(nodeOf(omittedColor).styles).toMatchObject({ h: 18, bg: t.raised, tooltip: "bug" });
  });
});

const INTERACTIVE = ["cursor_pointer", "hover", "on_click"];
const interactive = (element: unknown) =>
  nodeOf(element).calls.filter((call) => INTERACTIVE.includes(call));

describe("toggle chip", () => {
  test("an omitted color matches an explicitly undefined color", () => {
    const omitted = toggleChip(t, { id: "c", label: "bug", applied: false });
    const explicitUndefined = toggleChip(t, {
      id: "c",
      label: "bug",
      applied: false,
      color: undefined,
    });
    expect(visibleTree(omitted)).toEqual(visibleTree(explicitUndefined));
  });
  test("an applied chip fills on raised and toggles", () => {
    let pressed = 0;
    const chip = toggleChip(t, {
      id: "c",
      label: "bug",
      applied: true,
      color: "#ff0000",
      caption: "Remove bug",
      onClick: () => pressed++,
    });
    const node = nodeOf(chip);
    expect(node.styles).toMatchObject({
      h: 18,
      px: 4,
      rounded: 3,
      bg: t.raised,
      text_color: t.foreground,
      tooltip: "Remove bug",
    });
    expect(node.styles.border).toBeUndefined();
    expect(node.hoverStyles).toEqual({ bg: t.hover });
    expect(walk(chip).some((n) => n.styles.size === 8 && n.styles.bg === "#ff0000")).toBe(true);
    node.click!(undefined, undefined);
    expect(pressed).toBe(1);
  });
  test("an unapplied chip is outlined and muted; dim when inert", () => {
    const enabled = nodeOf(
      toggleChip(t, { id: "c", label: "bug", applied: false, color: undefined, onClick: () => {} }),
    );
    expect(enabled.styles).toMatchObject({
      border: 1,
      border_color: t.border,
      text_color: t.muted,
      tooltip: "bug",
    });
    const inert = toggleChip(t, { id: "c", label: "bug", applied: false, color: undefined });
    expect(nodeOf(inert).styles.text_color).toBe(t.dim);
    expect(interactive(inert)).toEqual([]);
    expect(walk(inert).some((n) => n.styles.size === 8)).toBe(false);
  });
  test("a pending chip is inert and trails an ellipsis", () => {
    const chip = toggleChip(t, {
      id: "c",
      label: "bug",
      applied: true,
      pending: true,
      color: undefined,
      onClick: () => {},
    });
    expect(interactive(chip)).toEqual([]);
    expect(texts(chip)).toEqual(["bug …"]);
  });
});
