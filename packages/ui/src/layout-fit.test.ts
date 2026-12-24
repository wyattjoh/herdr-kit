import { expect, test } from "bun:test";
import { LayoutFit } from "./layout-fit";

test("LayoutFit reports only changed widths", () => {
  const fit = new LayoutFit();
  expect(fit.width("a")).toBeUndefined();
  expect(fit.measured("a", 100)).toBe(true);
  expect(fit.measured("a", 100)).toBe(false);
  expect(fit.width("a")).toBe(100);
});

test("LayoutFit keeps one open menu at a time", () => {
  const fit = new LayoutFit();
  fit.setOpen("breadcrumb", true);
  expect(fit.isOpen("breadcrumb")).toBe(true);
  fit.setOpen("other", false);
  expect(fit.isOpen("breadcrumb")).toBe(true);
  fit.setOpen("breadcrumb", false);
  expect(fit.isOpen("breadcrumb")).toBe(false);
});
