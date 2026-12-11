import { dateKey } from "./dates";

export function calendarMonth<T extends { startDate: string }>(
  year: number,
  month: number,
  events: T[],
) {
  if (
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 9999 ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new RangeError("Invalid calendar year or month");
  }
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prefix = `${year}-${String(month).padStart(2, "0")}-`;
  const cells = Math.ceil((firstWeekday + count) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > count) return { day: null, events: [] as T[] };
    const key = `${prefix}${String(day).padStart(2, "0")}`;
    return {
      day,
      events: events.filter((event) => dateKey(event.startDate) === key),
    };
  });
}
