import { expect, it } from "vitest";
import { calendarMonth } from "./calendar";

it("aligns weekdays, supports leap years and keeps all events in the selected month", () => {
  const events = [
    { startDate: "2028-02-29", id: 1 },
    { startDate: "2028-02-29", id: 2 },
    { startDate: "2028-03-29", id: 3 },
  ];
  const days = calendarMonth(2028, 2, events);
  expect(days.filter((day) => day.day)).toHaveLength(29);
  expect(days[0].day).toBeNull();
  expect(days[2].day).toBe(1);
  expect(days.find((day) => day.day === 29)?.events).toHaveLength(2);
  expect(calendarMonth(2027, 2, []).filter((day) => day.day)).toHaveLength(28);
  expect(calendarMonth(2026, 4, []).filter((day) => day.day)).toHaveLength(30);
  expect(calendarMonth(2026, 1, []).filter((day) => day.day)).toHaveLength(31);
  expect(() => calendarMonth(2026, 13, [])).toThrow(RangeError);
});
