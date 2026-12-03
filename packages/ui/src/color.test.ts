import { describe, expect, test } from "bun:test";
import { darken, hexColor, opaqueOver, tint } from "./color";

describe("hexColor", () => {
  test("parses every hex length", () => {
    expect(hexColor("#fff")).toEqual([255, 255, 255, 1]);
    expect(hexColor("#11223344")).toEqual([0x11, 0x22, 0x33, 0x44 / 255]);
  });
  test("rejects non-hex", () => {
    expect(hexColor("red")).toBeUndefined();
    expect(hexColor("#12345")).toBeUndefined();
  });
});

describe("darken", () => {
  test("shades the panel color without adding alpha", () => {
    expect(darken("#1E1E2E", 0.2)).toBe("#181825");
  });
  test("preserves alpha in long and short hex colors", () => {
    expect(darken("#8040207F", 0.5)).toBe("#4020107f");
    expect(darken("#8427", 0.5)).toBe("#44221177");
    expect(darken("#842", 0.5)).toBe("#442211");
    expect(darken("#8420", 0.5)).toBe("#44221100");
  });
  test("clamps the amount and leaves unrecognized colors untouched", () => {
    expect(darken("#842", -1)).toBe("#842");
    expect(darken("#842", NaN)).toBe("#842");
    expect(darken("#842f", 2)).toBe("#000000ff");
    expect(darken("#bad-role", 0.2)).toBe("#bad-role");
  });
});

describe("opaqueOver", () => {
  test("composites a translucent canvas over the surface", () => {
    expect(opaqueOver("#ffffff80", "#000000")).toBe("#808080");
  });
  test("keeps the surface under a fully transparent canvas", () => {
    expect(opaqueOver("#ffffff00", "var")).toBe("var");
  });
  test("keeps a non-hex canvas", () => {
    expect(opaqueOver("canvas", "#000000")).toBe("canvas");
  });
});

describe("tint", () => {
  test("replaces alpha on short and long colors", () => {
    expect(tint("#abc", "1f")).toBe("#aabbcc1f");
    expect(tint("#a1b2c3ff", "1f")).toBe("#a1b2c31f");
  });
});
