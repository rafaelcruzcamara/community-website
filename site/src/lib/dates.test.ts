import { describe, expect, it } from "vitest";
import { dateKey, formatEventDate, todayKey } from "./dates";

describe("event dates", () => {
  it("preserves civil dates and validates real calendar dates", () => {
    expect(formatEventDate("2030-05-12")).toBe("12/05/2030");
    expect(dateKey("2030-02-30")).toBeUndefined();
    expect(dateKey("2028-02-29")).toBe("2028-02-29");
    expect(dateKey("2027-02-29")).toBeUndefined();
  });
  it("uses the mission timezone for instants and rejects ambiguous timestamps", () => {
    expect(dateKey("2030-05-12T02:00:00Z")).toBe("2030-05-11");
    expect(dateKey("2030-05-12T10:00:00-04:00")).toBe("2030-05-12");
    expect(todayKey(new Date("2030-05-12T02:00:00Z"))).toBe("2030-05-11");
    expect(dateKey("2030-05-12T10:00:00")).toBeUndefined();
    expect(formatEventDate("invalid")).toBe("Data a confirmar");
  });
});
