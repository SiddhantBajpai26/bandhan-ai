import { expect, it } from "vitest";
import { painPoints } from "./feedback";

it("shows ten anonymised summaries with only pain point and fix text", () => {
  expect(painPoints).toHaveLength(10);
  for (const entry of painPoints) expect(Object.keys(entry).sort()).toEqual(["fix", "pain"]);
});
