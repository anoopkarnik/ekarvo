import { describe, expect, it } from "vitest";
import { moneyToMinorUnits, formatMinorUnits } from "./financial-close-form";

describe("financial close amount entry", () => {
  it("converts exact nonnegative decimal amounts without floating point rounding", () => {
    expect(moneyToMinorUnits("10.05", 2)).toBe(1005);
    expect(moneyToMinorUnits("0", 0)).toBe(0);
    expect(moneyToMinorUnits("1.2", 2)).toBe(120);
    expect(moneyToMinorUnits("12", 0)).toBe(12);
    expect(moneyToMinorUnits("12.345", 3)).toBe(12345);
  });
  it("displays a signed comparison using the evidence's declared currency precision", () => {
    expect(formatMinorUnits(-5, 2, "USD")).toBe("-0.05 USD");
    expect(formatMinorUnits(12345, 3, "KWD")).toBe("12.345 KWD");
    expect(formatMinorUnits(123, 0, "JPY")).toBe("123 JPY");
    expect(formatMinorUnits(10, 4, "USD")).toBeNull();
    expect(formatMinorUnits(Number.NaN, 2, "USD")).toBeNull();
  });
  it("rejects unsupported precision, negative values and unsafe totals", () => {
    for (const value of [
      "",
      "-1",
      "1.001",
      "1e3",
      "90071992547410.00",
      "9".repeat(100),
    ])
      expect(moneyToMinorUnits(value, 2)).toBeNull();
    expect(moneyToMinorUnits("1.1", 0)).toBeNull();
    expect(moneyToMinorUnits("1.0001", 3)).toBeNull();
  });
});
