import { describe, expect, it } from "vitest";
import { clampWidth } from "./resizable";

describe("clampWidth", () => {
  const limits = { min: 160, max: 480, maxWindowFraction: 0.4 };

  it("keeps widths inside min and max", () => {
    expect(clampWidth(100, limits, 2000)).toBe(160);
    expect(clampWidth(300, limits, 2000)).toBe(300);
    expect(clampWidth(900, limits, 2000)).toBe(480);
  });

  it("caps at a share of the window when that's tighter than max", () => {
    expect(clampWidth(450, limits, 1000)).toBe(400);
  });

  it("never goes below min, even in a tiny window", () => {
    expect(clampWidth(300, limits, 200)).toBe(160);
  });
});
