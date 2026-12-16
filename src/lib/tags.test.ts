import { describe, expect, it } from "vitest";
import { findExistingTag, matchTags } from "./tags";

describe("matchTags", () => {
  const existing = ["Wide", "Over the shoulder", "Bad shot", "Good shot", "Closing", "wide angle"];

  it("returns nothing for an empty query", () => {
    expect(matchTags("  ", existing, [])).toEqual([]);
  });

  it("matches anywhere in the tag, case-insensitively, prefix matches first", () => {
    expect(matchTags("SHO", existing, [])).toEqual(["Bad shot", "Good shot", "Over the shoulder"]);
    expect(matchTags("wi", existing, [])).toEqual(["Wide", "wide angle"]);
  });

  it("puts prefix matches ahead of mid-word matches", () => {
    expect(matchTags("o", ["Wide", "Opening", "Closing"], [])).toEqual(["Opening", "Closing"]);
  });

  it("leaves out tags already applied, ignoring case", () => {
    expect(matchTags("wi", existing, ["wide"])).toEqual(["wide angle"]);
  });

  it("drops case-insensitive duplicates and respects the limit", () => {
    expect(matchTags("a", ["Alpha", "alpha", "Beta", "Gamma"], [], 2)).toEqual(["Alpha", "Beta"]);
  });
});

describe("findExistingTag", () => {
  it("finds the canonical casing of an existing tag", () => {
    expect(findExistingTag(" wide ", ["Wide", "Close"])).toBe("Wide");
    expect(findExistingTag("new", ["Wide"])).toBeUndefined();
  });
});
