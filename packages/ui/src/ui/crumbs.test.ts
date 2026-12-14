import { expect, test } from "bun:test";
import { byId, texts } from "@wyattjoh/herdr-dev/test/renderer";
import { div } from "gpui-kit";
import { THEME as t } from "../test/theme";
import { recordHeader } from "./crumbs";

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
