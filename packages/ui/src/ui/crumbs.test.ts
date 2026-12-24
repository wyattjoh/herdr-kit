import { expect, test } from "bun:test";
import { byId, nodeOf, texts } from "@wyattjoh/herdr-dev/test/renderer";
import { div, type Element } from "gpui-kit";
import { LayoutFit } from "../layout-fit";
import { THEME as t } from "../test/theme";
import { crumb, crumbBand, crumbPicker, recordHeader, titleRow } from "./crumbs";

test("recordHeader stacks the bands and decorates only the title slot", () => {
  const root = recordHeader(t, {
    id: "record",
    breadcrumbs: div().child("Project"),
    title: {
      identifier: "API-12",
      title: "Fix login",
      trailing: div().child("Copy"),
      decorateTitle: (slot) => slot.id("edit-title").on_click(() => {}),
    },
    metadata: div().child("Planned"),
  });
  expect(texts(root)).toEqual(["Project", "API-12", "Fix login", "Copy", "Planned"]);
  expect(byId(root, "record-title")).toBeDefined();
  expect(byId(root, "edit-title")?.click).toBeDefined();
  expect(byId(root, "record-title-trailing")?.click).toBeUndefined();
});

const cx = { notify: () => {}, stop_propagation: () => {} };

/** Reports a layout width for an element, as the host does after layout. */
const layout = (root: Element, id: string, width: number) => {
  const measure = byId(root, id)!.styles.on_size_change as (size: object, cx: unknown) => void;
  measure({ width, height: 20 }, cx);
};

const header = (fit: LayoutFit) =>
  titleRow(t, {
    identifier: "COORD-618",
    title: "Title row, property strip and breadcrumbs reflow at narrow widths",
    trailing: div().child("Copy"),
    fit,
  });

/** Renders the title row at a panel width, after one layout pass. */
const titleAt = (width: number) => {
  const fit = new LayoutFit();
  const first = header(fit);
  layout(first, "page-title", width);
  layout(first, "page-title-lead", 80);
  layout(first, "page-title-trailing", 70);
  return header(fit);
};

test("titleRow drops a title that cannot fit at 260 px to its own full-width line, last", () => {
  const row = nodeOf(titleAt(260));
  expect(row.calls).toContain("flex_wrap");
  expect(texts(row)).toEqual([
    "COORD-618",
    "Copy",
    "Title row, property strip and breadcrumbs reflow at narrow widths",
  ]);
  expect((row.children.at(-1) as ReturnType<typeof nodeOf>).calls).toContain("w_full");
});

test("titleRow keeps the title between the identifier and the control at 420 px", () => {
  const row = nodeOf(titleAt(420));
  expect(row.calls).not.toContain("flex_wrap");
  expect(texts(row)).toEqual([
    "COORD-618",
    "Title row, property strip and breadcrumbs reflow at narrow widths",
    "Copy",
  ]);
});

test("titleRow keeps a short title inline where it fits", () => {
  const fit = new LayoutFit();
  const render = () =>
    titleRow(t, { identifier: "COORD-618", title: "Areas", trailing: div(), fit });
  const first = render();
  layout(first, "page-title", 260);
  layout(first, "page-title-lead", 80);
  layout(first, "page-title-trailing", 70);
  expect(nodeOf(render()).calls).not.toContain("flex_wrap");
});

const visits: string[] = [];
const trail = () =>
  ["Area", "Project", "COORD#56", "COORD-618"].map((label, index) =>
    crumb(t, {
      id: `crumb-${index}`,
      label,
      current: index === 3,
      truncate: false,
      ...(index === 3 ? {} : { onClick: () => visits.push(label) }),
    }),
  );

/** Renders the band at a panel width with every crumb 80 px wide, after one layout pass. */
const bandAt = (width: number, fit = new LayoutFit()) => {
  const render = () => crumbBand(t, trail(), "breadcrumb", { fit });
  const first = render();
  layout(first, "breadcrumb", width);
  for (let index = 0; index < 4; index += 1) layout(first, `breadcrumb-slot-${index}`, 80);
  return { fit, render };
};

/** The text drawn inside the band, leaving out what is only laid out to be measured. */
const shown = (root: Element) =>
  nodeOf(root)
    .children.filter((child) => typeof child !== "string" && child.styles.opacity !== 0)
    .flatMap((child) => texts(child));

test("crumbBand collapses the middle levels at 260 px into a menu", () => {
  const { fit, render } = bandAt(260);
  expect(shown(render())).toEqual(["Area", "›", "…", "›", "COORD-618"]);
  expect(nodeOf(render()).calls).toContain("overflow_hidden");

  fit.setOpen("breadcrumb", true);
  const open = render();
  const menu = byId(open, "breadcrumb-more-menu-list")!;
  expect(texts(menu)).toEqual(["Project", "COORD#56"]);
  byId(menu, "crumb-2")!.click!({}, cx);
  expect(visits).toEqual(["COORD#56"]);
  expect(fit.isOpen("breadcrumb")).toBe(false);
});

test("crumbBand shows the whole trail where it fits", () => {
  const { render } = bandAt(420);
  expect(texts(render())).toEqual(["Area", "›", "Project", "›", "COORD#56", "›", "COORD-618"]);
  expect(byId(render(), "breadcrumb-more")).toBeUndefined();
});

test("crumbBand clips and keeps every crumb without a fit", () => {
  const band = crumbBand(t, trail());
  expect(nodeOf(band).calls).toContain("overflow_hidden");
  expect(texts(band)).toHaveLength(7);
});

test("titleRow gives a decorated title the full line through its wrapper", () => {
  const fit = new LayoutFit();
  const render = () =>
    titleRow(t, {
      identifier: "COORD-618",
      title: "A long title that cannot fit beside anything",
      decorateTitle: (slot) => div().id("menu").child(slot),
      fit,
    });
  const first = render();
  layout(first, "page-title", 200);
  layout(first, "page-title-lead", 100);
  expect((nodeOf(render()).children.at(-1) as ReturnType<typeof nodeOf>).calls).toContain("w_full");
});

test("crumbBand closes its menu when a hidden picker picks", () => {
  const fit = new LayoutFit();
  const picked: (string | undefined)[] = [];
  const render = () => {
    const crumbs = trail();
    crumbs[1] = crumbPicker(t, {
      id: "project",
      any: "All",
      choices: [{ name: "Kit" }],
      open: true,
      current: false,
      browse: () => {},
      pick: (key) => picked.push(key),
      setOpen: () => {},
    });
    return crumbBand(t, crumbs, "breadcrumb", { fit });
  };
  const first = render();
  layout(first, "breadcrumb", 260);
  for (let index = 0; index < 4; index += 1) layout(first, `breadcrumb-slot-${index}`, 80);
  fit.setOpen("breadcrumb", true);
  byId(render(), "project-Kit")!.click!({}, cx);
  expect(picked).toEqual(["Kit"]);
  expect(fit.isOpen("breadcrumb")).toBe(false);
});
