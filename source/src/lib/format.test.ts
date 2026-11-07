import { describe, expect, it } from "vitest";
import { inrWords } from "./format";

describe("inrWords", () => {
  it("shows lakhs below one crore", () => expect(inrWords(32_00_000)).toBe("₹32 lakh"));
  it("switches to crores at 1 crore", () => expect(inrWords(1_00_00_000)).toBe("₹1 crore"));
  it("shows decimals in crores", () => expect(inrWords(1_50_00_000)).toBe("₹1.5 crore"));
});
