import { describe, expect, it } from "vitest";
import { wrapLines } from "./wrap.js";

describe("wrapLines", () => {
  it("counts the lines a wrapping row takes", () => {
    expect(wrapLines([], 6, 300)).toBe(0);
    expect(wrapLines([147, 147], 6, 300)).toBe(1);
    expect(wrapLines([148, 148], 6, 300)).toBe(2);
    expect(wrapLines([150, 150, 150], 6, 300)).toBe(3);
  });
  it("gives a chip wider than the line one line, since it truncates there", () => {
    expect(wrapLines([500], 6, 300)).toBe(1);
    expect(wrapLines([500, 40], 6, 300)).toBe(2);
  });
});
