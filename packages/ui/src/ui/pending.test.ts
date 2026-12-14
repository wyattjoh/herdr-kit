import { describe, expect, test } from "bun:test";
import { byId, nodeOf, texts, walk } from "@wyattjoh/herdr-dev/test/renderer";
import { div } from "gpui-kit";
import { tint } from "../color";
import { HERDR_ICONS } from "../icons";
import { PendingReveal } from "../pending-reveal";
import { PENDING } from "../tokens";
import { THEME as t } from "../test/theme";
import { pendingOverlay, revealRows } from "./pending";

const content = () => div().id("page").child("Row");

describe("pendingOverlay", () => {
  test("shows the content at full opacity with no scrim when idle", () => {
    const el = pendingOverlay(t, { id: "list", pending: false, content: content() });
    expect(byId(el, "list-content")!.styles.opacity).toBe(1);
    expect(byId(el, "list-scrim")).toBeUndefined();
    expect(byId(el, "page")).toBeDefined();
  });

  test("keeps content undimmed and renders no overlay while a delayed load is pending", () => {
    const state = new PendingReveal();
    const cx = { notify: () => {}, timer: { after: () => undefined } };
    state.start(cx, 150);
    const el = pendingOverlay(t, {
      id: "list",
      pending: state.showingOverlay,
      content: content(),
    });
    expect(state.pending).toBe(true);
    expect(byId(el, "list-content")!.styles.opacity).toBe(1);
    expect(byId(el, "list-scrim")).toBeUndefined();
  });

  test("fades the content under a scrim, braille spinner and label while pending", () => {
    const el = pendingOverlay(t, {
      id: "list",
      pending: true,
      content: content(),
      label: "Fetching page 3",
    });
    expect(byId(el, "list-content")!.styles.opacity).toBe(PENDING.dim);
    const scrim = byId(el, "list-scrim")!;
    expect(scrim.styles).toMatchObject({ absolute: true, inset_0: true });
    expect(scrim.styles.bg).toBe(tint(t.surface, PENDING.scrimAlpha));
    expect(byId(el, "list-spinner")!.styles.frames).toEqual([[...PENDING.frames], PENDING.frameMs]);
    expect(texts(el)).toContain("Fetching page 3");
  });

  test("takes a dim, a ring spinner and no scrim", () => {
    const el = pendingOverlay(t, {
      id: "list",
      pending: true,
      content: content(),
      dim: 0.5,
      spinner: "ring",
      scrim: false,
    });
    expect(byId(el, "list-content")!.styles.opacity).toBe(0.5);
    expect(byId(el, "list-scrim")!.styles.bg).toBeUndefined();
    expect(byId(el, "list-spinner")).toBeUndefined();
    const ring = walk(el).find((node) => node.kind === "svg")!;
    expect(ring.styles).toMatchObject({ asset: HERDR_ICONS.spinner, spin: PENDING.spinMs });
  });
});

describe("revealRows", () => {
  const rows = () => [0, 1, 2].map((n) => div().id(`row-${n}`));

  test("wraps rows in generation-keyed wrappers with staggered fades", () => {
    const state = new PendingReveal();
    const wrapped = revealRows(state, "issues", rows());
    expect(wrapped.map((row) => nodeOf(row).styles.id)).toEqual([
      "issues-0-0",
      "issues-0-1",
      "issues-0-2",
    ]);
    wrapped.forEach((row, index) => {
      expect(nodeOf(row).styles.opacity).toBe(1);
      expect(nodeOf(row).styles.transition).toEqual([
        "opacity",
        { duration: PENDING.revealDuration, delay: index * PENDING.stagger, easing: "ease-out" },
      ]);
      expect(byId(row, `row-${index}`)).toBeDefined();
    });
  });

  test("starts a finished batch hidden under new ids", () => {
    const state = new PendingReveal();
    state.finish({ notify: () => {}, timer: { after: () => undefined } });
    const wrapped = revealRows(state, "issues", rows());
    expect(nodeOf(wrapped[0]!).styles.id).toBe("issues-1-0");
    expect(nodeOf(wrapped[0]!).styles.opacity).toBe(0);
  });

  test("caps the delay and takes its own stagger and duration", () => {
    const many = Array.from({ length: 30 }, (_, n) => div().id(`r-${n}`));
    const wrapped = revealRows(new PendingReveal(), "long", many, { stagger: 100, duration: 300 });
    const [, last] = nodeOf(wrapped[29]!).styles.transition as [
      string,
      { delay: number; duration: number },
    ];
    expect(last).toMatchObject({ delay: PENDING.maxDelay, duration: 300 });
  });
});
