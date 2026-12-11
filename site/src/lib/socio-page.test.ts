import { describe, expect, it } from "vitest";
import { formatBrazilianPhone } from "./socio-page";

describe("formatBrazilianPhone", () => {
  it("formats 11-digit mobile numbers and strips non-digits", () => {
    expect(formatBrazilianPhone("65992237716")).toBe("(65) 99223-7716");
    expect(formatBrazilianPhone("(65) 99223-7716abc999")).toBe(
      "(65) 99223-7716",
    );
  });

  it("formats 10-digit landline numbers and partial input safely", () => {
    expect(formatBrazilianPhone("6533221100")).toBe("(65) 3322-1100");
    expect(formatBrazilianPhone("65")).toBe("65");
    expect(formatBrazilianPhone("")).toBe("");
  });
});
