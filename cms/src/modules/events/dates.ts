import { EventSchema, type EventContract } from "@missao-servos/contracts";
import type { events } from "@/db/schema";

export const EVENT_TIME_ZONE = "America/Cuiaba";

export function toCuiabaDateKey(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: EVENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (name: string) =>
    parts.find((item) => item.type === name)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function parseEventDateInput(
  value: string | null | undefined,
): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // Datas civis (YYYY-MM-DD) recebem meio-dia UTC para preservar o mesmo dia
  // tanto em UTC quanto em America/Cuiaba (UTC-4).
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T12:00:00Z`);
  }
  return new Date(trimmed);
}

export function isEventDisplayActive(
  row: {
    status: string;
    deletedAt: Date | null;
    displayStartsAt: Date | null;
    displayEndsAt: Date | null;
  },
  now: Date = new Date(),
): boolean {
  if (row.status !== "published" || row.deletedAt !== null) {
    return false;
  }

  const today = toCuiabaDateKey(now);
  if (row.displayStartsAt) {
    const startKey = toCuiabaDateKey(row.displayStartsAt);
    if (startKey && today < startKey) return false;
  }
  if (row.displayEndsAt) {
    const endKey = toCuiabaDateKey(row.displayEndsAt);
    if (endKey && today > endKey) return false;
  }

  return true;
}

export function toPublicEventContract(
  row: typeof events.$inferSelect,
  coverMedia?: {
    publicUrl: string;
    width: number | null;
    height: number | null;
  },
): EventContract {
  const startKey = row.startsAt ? toCuiabaDateKey(row.startsAt) : "";
  const endKey = row.endsAt ? toCuiabaDateKey(row.endsAt) : "";
  const regStartKey = row.registrationStartsAt
    ? toCuiabaDateKey(row.registrationStartsAt)
    : "";
  const regEndKey = row.registrationEndsAt
    ? toCuiabaDateKey(row.registrationEndsAt)
    : "";

  return EventSchema.parse({
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    cover: coverMedia?.publicUrl ?? "",
    ...(coverMedia
      ? {
          coverMedia: {
            src: coverMedia.publicUrl,
            ...(coverMedia.width ? { width: coverMedia.width } : {}),
            ...(coverMedia.height ? { height: coverMedia.height } : {}),
          },
        }
      : {}),
    coverObjectPosition: row.coverObjectPosition,
    description: row.description,
    schedule: row.schedule,
    importantInfo: row.importantInfo,
    location: {
      name: row.venueName,
      address: row.address,
      city: row.city,
      state: row.state,
      maps: row.mapsUrl ?? "",
    },
    startDate: startKey,
    endDate: endKey,
    startsAt: row.startsAt ? row.startsAt.toISOString() : "",
    endsAt: row.endsAt ? row.endsAt.toISOString() : "",
    displayStartsAt: row.displayStartsAt
      ? row.displayStartsAt.toISOString()
      : "",
    displayEndsAt: row.displayEndsAt ? row.displayEndsAt.toISOString() : "",
    registrationUrl: (row.registrationUrl ?? "").replace(/^\/?hallell\.html(?=[?#]|$)/i, "/hallel.html"),
    registrationStarts: regStartKey,
    registrationEnds: regEndKey,
    registrationStartsAt: row.registrationStartsAt
      ? row.registrationStartsAt.toISOString()
      : "",
    registrationEndsAt: row.registrationEndsAt
      ? row.registrationEndsAt.toISOString()
      : "",
    status: row.status,
    featured: row.isFeatured,
    fixed: row.isFixed,
    sortOrder: row.sortOrder,
    ...(row.categoryLabel ? { label: row.categoryLabel } : {}),
  });
}
