import { describe, expect, it } from "vitest";
import { computeStaggerDelay, shouldEnableMotion } from "./motion";

describe("motion helpers", () => {
  it("enables motion only when reduced motion is off and IntersectionObserver exists", () => {
    expect(shouldEnableMotion(false, true)).toBe(true);
    expect(shouldEnableMotion(true, true)).toBe(false);
    expect(shouldEnableMotion(false, false)).toBe(false);
    expect(shouldEnableMotion(true, false)).toBe(false);
  });

  it("computes clamped stagger delays with default step and cap", () => {
    expect(computeStaggerDelay(-2)).toBe(0);
    expect(computeStaggerDelay(0)).toBe(0);
    expect(computeStaggerDelay(1)).toBe(55);
    expect(computeStaggerDelay(3)).toBe(165);
    expect(computeStaggerDelay(5)).toBe(275);
    expect(computeStaggerDelay(9)).toBe(275);
  });

  it("supports custom step and maxSteps values", () => {
    expect(computeStaggerDelay(2, 40, 4)).toBe(80);
    expect(computeStaggerDelay(6, 40, 4)).toBe(160);
    expect(computeStaggerDelay(2, -10, 4)).toBe(0);
    expect(computeStaggerDelay(2, 40, -1)).toBe(0);
  });
});
