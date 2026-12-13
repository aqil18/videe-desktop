import { describe, expect, test } from "vitest";
import { buildFolderTree, isInFolder, relativeFolder, treeHasFolder } from "./folders";

describe("relativeFolder", () => {
  test("returns the folder relative to the library root", () => {
    expect(relativeFolder("/lib/a.mp4", "/lib")).toBe("");
    expect(relativeFolder("/lib/Day 1/a.mp4", "/lib")).toBe("Day 1");
    expect(relativeFolder("/lib/Day 1/Cam A/a.mp4", "/lib/")).toBe("Day 1/Cam A");
  });

  test("doesn't treat a sibling folder sharing the root's prefix as inside it", () => {
    expect(relativeFolder("/library2/x/a.mp4", "/lib")).toBe("");
  });

  test("handles Windows separators", () => {
    expect(relativeFolder("C:\\lib\\Day 1\\a.mp4", "C:\\lib")).toBe("Day 1");
  });
});

describe("isInFolder", () => {
  test("matches the folder itself and anything below it", () => {
    expect(isInFolder("Day 1", "Day 1")).toBe(true);
    expect(isInFolder("Day 1/Cam A", "Day 1")).toBe(true);
    expect(isInFolder("Day 10", "Day 1")).toBe(false);
    expect(isInFolder("", "Day 1")).toBe(false);
  });

  test("the root contains everything", () => {
    expect(isInFolder("", "")).toBe(true);
    expect(isInFolder("Day 1/Cam A", "")).toBe(true);
  });
});

describe("buildFolderTree", () => {
  const tree = buildFolderTree(["", "Day 2", "Day 10/Cam A", "Day 10/Cam A", "Day 10", "Day 2/Cam B"]);

  test("counts clips in each folder including its subfolders", () => {
    expect(tree.clipCount).toBe(6);
    const [day2, day10] = tree.children;
    expect(day2.path).toBe("Day 2");
    expect(day2.clipCount).toBe(2);
    expect(day10.clipCount).toBe(3);
    expect(day10.children[0]).toMatchObject({ path: "Day 10/Cam A", name: "Cam A", clipCount: 2 });
  });

  test("sorts folder names numerically", () => {
    expect(tree.children.map((c) => c.name)).toEqual(["Day 2", "Day 10"]);
  });

  test("treeHasFolder finds nested folders and rejects missing ones", () => {
    expect(treeHasFolder(tree, "")).toBe(true);
    expect(treeHasFolder(tree, "Day 10/Cam A")).toBe(true);
    expect(treeHasFolder(tree, "Day 1")).toBe(false);
    expect(treeHasFolder(tree, "Day 10/Cam Z")).toBe(false);
  });
});
