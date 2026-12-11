export const EVENT_TIME_ZONE = "America/Cuiaba";

/** Civil dates are not instants: preserve their calendar day in every timezone. */
export function dateKey(value?: string | null): string | undefined {
  if (!value) return undefined;
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T12:00:00Z`);
    return !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === text
      ? text
      : undefined;
  }
  // Require an explicit offset for timestamps to avoid depending on the build host.
  if (!/^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/i.test(text))
    return undefined;
  if (!dateKey(text.slice(0, 10))) return undefined;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return undefined;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: EVENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (name: string) =>
    parts.find((item) => item.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function timestamp(value?: string | null): number | undefined {
  if (!dateKey(value)) return undefined;
  return Date.parse(value!.length === 10 ? `${value}T12:00:00Z` : value!);
}

export function todayKey(now = new Date()): string {
  return dateKey(now.toISOString())!;
}

export function formatEventDate(value?: string | null): string {
  const key = dateKey(value);
  return key ? key.split("-").reverse().join("/") : "Data a confirmar";
}
