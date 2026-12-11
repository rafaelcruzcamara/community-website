import type { Event } from "../types/event";
import { API_URL } from "../lib/api";
import { dateKey, timestamp, todayKey } from "../lib/dates";

const EVENTS_API_URL = `${API_URL}/events`;
const API_TIMEOUT_MS = 10_000;
let buildEventsPromise: Promise<Event[]> | undefined;

type ApiRecord = Record<string, unknown>;

function asRecord(value: unknown): ApiRecord | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  return value as ApiRecord;
}

function asText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

function firstText(...values: unknown[]): string | undefined {
  for (const value of values) {
    const text = asText(value);
    if (text) return text;
  }

  return undefined;
}

function asBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

function safeExternalUrl(value: unknown): string {
  const text = asText(value);
  if (!text) return "";

  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function safeImageSource(value: unknown): string {
  const text = asText(value);
  if (!text || /[\u0000-\u001f\\]/.test(text) || text.startsWith("//")) {
    return "";
  }

  if (/^[a-z][a-z\d+.-]*:/i.test(text)) {
    return safeExternalUrl(text);
  }

  try {
    return new URL(text, `${API_URL}/`).href;
  } catch {
    return "";
  }
}

function normalizeSlug(value: string | undefined | null): string {
  if (!value) return "";
  return value
    .toString()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function parseTimestamp(value: string | undefined | null): number | undefined {
  return timestamp(value);
}

function asDateText(value: unknown): string {
  const text = asText(value);
  return text && parseTimestamp(text) !== undefined ? text : "";
}

function firstDateText(...values: unknown[]): string {
  for (const value of values) {
    const date = asDateText(value);
    if (date) return date;
  }

  return "";
}

function toDateKey(value: string | undefined | null): string | undefined {
  return dateKey(value);
}

function getTodayDateKey(): string {
  return todayKey();
}

function isPublished(status: string | undefined): boolean {
  return status === undefined || status.toLowerCase() === "published";
}

function eventIsVisible(event: Event): boolean {
  if (!isPublished(event.status)) {
    return false;
  }

  const today = getTodayDateKey();
  const displayStarts = toDateKey(event.displayStartsAt);
  const displayEnds = toDateKey(event.displayEndsAt);

  if (
    (event.displayStartsAt && !displayStarts) ||
    (event.displayEndsAt && !displayEnds)
  )
    return false;

  if (displayStarts && today < displayStarts) {
    return false;
  }

  if (displayEnds && today > displayEnds) {
    return false;
  }

  return true;
}

function mapEvent(value: unknown): Event | undefined {
  const apiEvent = asRecord(value);
  if (!apiEvent) return undefined;

  const title = firstText(apiEvent.name, apiEvent.title);
  const id = firstText(apiEvent.id, apiEvent.slug, title);
  const slug = normalizeSlug(firstText(apiEvent.slug, id, title));
  if (!title || !id || !slug) return undefined;

  const location = asRecord(apiEvent.location);
  const startsAt = firstDateText(apiEvent.starts_at, apiEvent.start_at);
  const endsAt = firstDateText(apiEvent.ends_at, apiEvent.end_at);
  const registrationStartsAt = firstDateText(
    apiEvent.registration_starts_at,
    apiEvent.registrationStartAt,
  );
  const registrationEndsAt = firstDateText(
    apiEvent.registration_ends_at,
    apiEvent.registrationEndAt,
  );

  if (startsAt && endsAt && timestamp(endsAt)! < timestamp(startsAt)!)
    return undefined;
  if (
    registrationStartsAt &&
    registrationEndsAt &&
    timestamp(registrationEndsAt)! < timestamp(registrationStartsAt)!
  )
    return undefined;

  return {
    id,
    slug,
    title,
    summary: firstText(apiEvent.summary, apiEvent.description) ?? "",
    cover: safeImageSource(firstText(apiEvent.cover_url, apiEvent.cover_path)),
    description: firstText(apiEvent.description, apiEvent.summary) ?? "",
    schedule: firstText(apiEvent.schedule, apiEvent.description) ?? "",
    importantInfo: asText(apiEvent.important_information) ?? "",
    location: {
      name: firstText(apiEvent.venue_name, location?.name) ?? "",
      address: firstText(apiEvent.address, location?.address) ?? "",
      city: firstText(apiEvent.city, location?.city) ?? "",
      state: firstText(apiEvent.state, location?.state) ?? "",
      maps: safeExternalUrl(firstText(apiEvent.maps_url, location?.maps)),
    },
    startDate: dateKey(startsAt) ?? "",
    endDate: dateKey(endsAt) ?? "",
    startsAt,
    endsAt,
    displayStartsAt:
      firstText(apiEvent.display_starts_at, apiEvent.display_start_at) ?? "",
    displayEndsAt:
      firstText(apiEvent.display_ends_at, apiEvent.display_end_at) ?? "",
    registrationUrl:
      safeExternalUrl(
        firstText(apiEvent.registration_url, apiEvent.registrationUrl),
      ) || "#",
    registrationStarts: dateKey(registrationStartsAt) ?? "",
    registrationEnds: dateKey(registrationEndsAt) ?? "",
    registrationStartsAt:
      registrationStartsAt ||
      firstText(
        apiEvent.registration_starts_at,
        apiEvent.registrationStartAt,
      ) ||
      "",
    registrationEndsAt:
      registrationEndsAt ||
      firstText(apiEvent.registration_ends_at, apiEvent.registrationEndAt) ||
      "",
    status: asText(apiEvent.status)?.toLowerCase() ?? "draft",
    featured: asBoolean(apiEvent.is_featured),
    fixed: asBoolean(apiEvent.is_fixed),
    label: firstText(apiEvent.category, apiEvent.venue_name),
  };
}

export class EventsUnavailableError extends Error {
  constructor(public readonly reason: string) {
    super(`Events API unavailable (${reason})`);
    this.name = "EventsUnavailableError";
  }
}

async function fetchEventsFromApi(): Promise<Event[]> {
  const startedAt = performance.now();
  let reason = "network";
  try {
    const response = await fetch(EVENTS_API_URL, {
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!response.ok) {
      reason = `HTTP ${response.status}`;
      throw new Error(reason);
    }

    reason = "invalid-json";
    const data: unknown = await response.json();
    const envelope = asRecord(data);
    const rows: unknown = Array.isArray(data) ? data : envelope?.events;
    if (!Array.isArray(rows)) {
      reason = "invalid-shape";
      throw new Error("Invalid response shape");
    }

    const events = rows
      .map(mapEvent)
      .filter((event): event is Event => Boolean(event));
    if (rows.length > 0 && events.length === 0) {
      reason = "invalid-records";
      throw new Error("Response did not contain valid events");
    }

    const slugs = new Set<string>();
    for (const event of events) {
      if (slugs.has(event.slug)) {
        reason = "duplicate-slug";
        throw new Error(reason);
      }
      slugs.add(event.slug);
    }

    return events;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    )
      reason = "timeout";
    console.error(
      `Events API failed: ${reason}. Build cannot publish incomplete event data.`,
      {
        durationMs: Math.round(performance.now() - startedAt),
      },
    );
    throw new EventsUnavailableError(reason);
  }
}

function loadEvents(): Promise<Event[]> {
  if (!import.meta.env.PROD) {
    return fetchEventsFromApi();
  }

  buildEventsPromise ??= fetchEventsFromApi();
  return buildEventsPromise;
}

export async function getAllEvents(): Promise<Event[]> {
  return loadEvents();
}

export async function getPublishedEvents(): Promise<Event[]> {
  return (await loadEvents()).filter((event) => isPublished(event.status));
}

export async function getEvents(): Promise<Event[]> {
  const events = await loadEvents();
  return [...events].filter(eventIsVisible).sort((a, b) => {
    const aDate = parseTimestamp(a.startsAt || a.startDate) ?? Infinity;
    const bDate = parseTimestamp(b.startsAt || b.startDate) ?? Infinity;
    return aDate - bDate;
  });
}

export async function getFeaturedEvent(): Promise<Event | undefined> {
  const events = await getEvents();
  return events.find((event) => event.featured);
}

export async function getEventBySlug(slug: string): Promise<Event | undefined> {
  const events = await getPublishedEvents();
  const normalizedSlug = normalizeSlug(slug);
  return events.find(
    (event) =>
      event.id === slug ||
      event.slug === slug ||
      normalizeSlug(event.slug) === normalizedSlug,
  );
}
