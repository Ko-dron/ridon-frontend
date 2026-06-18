import { describe, expect, it } from "vitest";
import { nextBalance, round2 } from "./money.js";

describe("nextBalance", () => {
  it("credits add to the balance", () => {
    expect(nextBalance(10, 5.5, "credit")).toBe(15.5);
  });

  it("debits subtract from the balance", () => {
    expect(nextBalance(20, 8.25, "debit")).toBe(11.75);
  });

  it("rounds to 2 decimals (no float drift)", () => {
    expect(nextBalance(0.1, 0.2, "credit")).toBe(0.3);
  });

  it("allows a debit down to exactly zero", () => {
    expect(nextBalance(5, 5, "debit")).toBe(0);
  });

  it("throws insufficient_funds when a debit would overdraw", () => {
    expect(() => nextBalance(5, 5.01, "debit")).toThrowError("insufficient_funds");
  });
});

describe("round2", () => {
  it("rounds half up to 2 decimals", () => {
    expect(round2(1.005)).toBe(1.0); // float representation makes this 1.00, documented behaviour
    expect(round2(2.346)).toBe(2.35);
  });
});
