import type { EventContract } from "@missao-servos/contracts";
import type { Event } from "../types/event";
import { getConfiguredApiUrl, validateHttpBaseUrl } from "../lib/api";
import { dateKey, timestamp, todayKey } from "../lib/dates";
import { getCmsBootstrap, getCmsMode } from "./cms";

const API_TIMEOUT_MS = 10_000;
let buildEventsPromise: Promise<Event[]> | undefined;

type ApiRecord = Record<string, unknown>;

function resolveEventsApiUrl(): string {
  const explicitApiUrl = (
    import.meta.env?.PUBLIC_API_URL ??
    process.env.PUBLIC_API_URL ??
    ""
  ).trim();
  if (explicitApiUrl) {
    return `${validateHttpBaseUrl(explicitApiUrl, "PUBLIC_API_URL")}/events`;
  }

  const explicitCmsUrl = (
    import.meta.env?.PUBLIC_CMS_URL ??
    process.env.PUBLIC_CMS_URL ??
    ""
  ).trim();
  if (explicitCmsUrl) {
    return `${validateHttpBaseUrl(explicitCmsUrl, "PUBLIC_CMS_URL")}/api/v1/public/events`;
  }

  throw new EventsUnavailableError("missing-api-url");
}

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

function safeHref(value: unknown): string {
  const text = asText(value);
  if (!text || /[\u0000-\u001f\\]/.test(text) || text.startsWith("//")) {
    return "";
  }
  if (text.startsWith("/") || text.startsWith("#")) {
    return text;
  }
  return safeExternalUrl(text);
}

function safeImageSource(value: unknown): string {
  const text = asText(value);
  if (!text || /[\u0000-\u001f\\]/.test(text) || text.startsWith("//")) {
    return "";
  }

  if (/^[a-z][a-z\d+.-]*:/i.test(text)) {
    return safeExternalUrl(text);
  }

  const baseUrl = getConfiguredApiUrl();
  if (!baseUrl) return "";

  try {
    return new URL(text, `${baseUrl}/`).href;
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

function mapContractEvent(item: EventContract): Event {
  const startsAt = item.startsAt || item.startDate;
  const endsAt = item.endsAt || item.endDate;
  const registrationStartsAt =
    item.registrationStartsAt || item.registrationStarts;
  const registrationEndsAt = item.registrationEndsAt || item.registrationEnds;

  return {
    id: item.id,
    slug: normalizeSlug(item.slug),
    title: item.title.trim(),
    summary: item.summary,
    cover: safeImageSource(item.cover || item.coverMedia?.src),
    ...(item.coverObjectPosition
      ? { coverObjectPosition: item.coverObjectPosition }
      : {}),
    description: item.description,
    schedule: item.schedule,
    importantInfo: item.importantInfo,
    location: {
      name: item.location.name,
      address: item.location.address,
      city: item.location.city,
      state: item.location.state,
      maps: safeExternalUrl(item.location.maps),
    },
    startDate: item.startDate || dateKey(startsAt) || "",
    endDate: item.endDate || dateKey(endsAt) || "",
    startsAt,
    endsAt,
    displayStartsAt: item.displayStartsAt,
    displayEndsAt: item.displayEndsAt,
    registrationUrl: safeHref(item.registrationUrl) || "#",
    registrationStarts:
      item.registrationStarts || dateKey(registrationStartsAt) || "",
    registrationEnds:
      item.registrationEnds || dateKey(registrationEndsAt) || "",
    registrationStartsAt,
    registrationEndsAt,
    status: item.status,
    featured: item.featured,
    fixed: item.fixed,
    sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
    label: item.label,
  };
}

function mapEvent(value: unknown): Event | undefined {
  const apiEvent = asRecord(value);
  if (!apiEvent) return undefined;

  const title = firstText(apiEvent.name, apiEvent.title) ?? "";
  const id = firstText(apiEvent.id, apiEvent.slug, title);
  const slug = normalizeSlug(firstText(apiEvent.slug, id, title));
  if (!id || !slug) return undefined;

  const location = asRecord(apiEvent.location);
  const coverMedia = asRecord(apiEvent.coverMedia);
  const startsAt = firstDateText(
    apiEvent.starts_at,
    apiEvent.start_at,
    apiEvent.startsAt,
    apiEvent.startDate,
  );
  const endsAt = firstDateText(
    apiEvent.ends_at,
    apiEvent.end_at,
    apiEvent.endsAt,
    apiEvent.endDate,
  );
  const registrationStartsAt = firstDateText(
    apiEvent.registration_starts_at,
    apiEvent.registrationStartAt,
    apiEvent.registrationStartsAt,
    apiEvent.registrationStarts,
  );
  const registrationEndsAt = firstDateText(
    apiEvent.registration_ends_at,
    apiEvent.registrationEndAt,
    apiEvent.registrationEndsAt,
    apiEvent.registrationEnds,
  );

  if (startsAt && endsAt && timestamp(endsAt)! < timestamp(startsAt)!)
    return undefined;
  if (
    registrationStartsAt &&
    registrationEndsAt &&
    timestamp(registrationEndsAt)! < timestamp(registrationStartsAt)!
  )
    return undefined;

  const coverObjectPosition = asText(apiEvent.coverObjectPosition);

  return {
    id,
    slug,
    title,
    summary: firstText(apiEvent.summary, apiEvent.description) ?? "",
    cover: safeImageSource(
      firstText(
        apiEvent.cover_url,
        apiEvent.cover_path,
        apiEvent.cover,
        coverMedia?.src,
      ),
    ),
    ...(coverObjectPosition ? { coverObjectPosition } : {}),
    description: firstText(apiEvent.description, apiEvent.summary) ?? "",
    schedule: firstText(apiEvent.schedule, apiEvent.description) ?? "",
    importantInfo:
      firstText(apiEvent.important_information, apiEvent.importantInfo) ?? "",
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
      firstText(
        apiEvent.display_starts_at,
        apiEvent.display_start_at,
        apiEvent.displayStartsAt,
      ) ?? "",
    displayEndsAt:
      firstText(
        apiEvent.display_ends_at,
        apiEvent.display_end_at,
        apiEvent.displayEndsAt,
      ) ?? "",
    registrationUrl:
      safeHref(
        firstText(apiEvent.registration_url, apiEvent.registrationUrl),
      ) || "#",
    registrationStarts: dateKey(registrationStartsAt) ?? "",
    registrationEnds: dateKey(registrationEndsAt) ?? "",
    registrationStartsAt:
      registrationStartsAt ||
      firstText(
        apiEvent.registration_starts_at,
        apiEvent.registrationStartAt,
        apiEvent.registrationStartsAt,
      ) ||
      "",
    registrationEndsAt:
      registrationEndsAt ||
      firstText(
        apiEvent.registration_ends_at,
        apiEvent.registrationEndAt,
        apiEvent.registrationEndsAt,
      ) ||
      "",
    status: asText(apiEvent.status)?.toLowerCase() ?? "draft",
    featured: asBoolean(apiEvent.is_featured ?? apiEvent.featured),
    fixed: asBoolean(apiEvent.is_fixed ?? apiEvent.fixed),
    sortOrder:
      typeof apiEvent.sortOrder === "number" &&
      Number.isFinite(apiEvent.sortOrder)
        ? apiEvent.sortOrder
        : typeof apiEvent.sort_order === "number" &&
            Number.isFinite(apiEvent.sort_order)
          ? apiEvent.sort_order
          : 0,
    label: firstText(apiEvent.category, apiEvent.label, apiEvent.venue_name),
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
  const eventsApiUrl = resolveEventsApiUrl();
  let reason = "network";
  try {
    const response = await fetch(eventsApiUrl, {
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

async function fetchEventsFromBootstrap(): Promise<Event[]> {
  const startedAt = performance.now();
  try {
    const bootstrap = await getCmsBootstrap();
    const mapped = bootstrap.events.map(mapContractEvent);
    const slugs = new Set<string>();
    for (const event of mapped) {
      if (slugs.has(event.slug)) {
        throw new EventsUnavailableError("duplicate-slug");
      }
      slugs.add(event.slug);
    }
    return mapped;
  } catch (error) {
    const reason =
      error &&
      typeof error === "object" &&
      "reason" in error &&
      typeof error.reason === "string"
        ? error.reason
        : "bootstrap";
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
  const loader =
    getCmsMode() === "remote" ? fetchEventsFromBootstrap : fetchEventsFromApi;

  if (!import.meta.env.PROD) {
    return loader();
  }

  buildEventsPromise ??= loader();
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
    if (aDate !== bDate) return aDate - bDate;
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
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
