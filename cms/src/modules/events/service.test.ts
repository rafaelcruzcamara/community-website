import {
  CreateEventInputSchema,
  UpdateEventInputSchema,
} from "@missao-servos/contracts";
import { describe, expect, it } from "vitest";
import type { CmsDatabase } from "@/db";
import { auditLogs, events, mediaAssets } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { isEventDisplayActive } from "./dates";
import {
  createAdminEvent,
  listAdminEvents,
  listPublicEvents,
  softDeleteAdminEvent,
  updateAdminEvent,
} from "./service";

type EventRow = typeof events.$inferSelect;
type AuditRow = {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  requestId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
};

const MEDIA_ID = "20000000-0000-4000-8000-000000000010";
const ACTOR_ID = "10000000-0000-4000-8000-000000000001";

function createFakeEventsDb(state: {
  events: EventRow[];
  audits: AuditRow[];
  media: Array<{
    id: string;
    publicUrl: string;
    width: number | null;
    height: number | null;
    altDefault: string;
    status: string;
    deletedAt: Date | null;
  }>;
}): CmsDatabase {
  let seq = 1;

  function makeEventId(): string {
    const suffix = String(seq++).padStart(12, "0");
    return `30000000-0000-4000-8000-${suffix}`;
  }

  function extractIdempotencyKeyFromLogQuery(condition: unknown): string | null {
    // Busca recursivamente nas chunks/params de drizzle SQL (evitando ciclos).
    const found: string[] = [];
    const seen = new Set<unknown>();
    const walk = (node: unknown) => {
      if (typeof node === "string") {
        found.push(node);
        return;
      }
      if (!node || typeof node !== "object" || seen.has(node)) return;
      seen.add(node);
      if ("value" in node && typeof (node as { value?: unknown }).value === "string") {
        found.push((node as { value: string }).value);
      }
      for (const value of Object.values(node as Record<string, unknown>)) {
        if (Array.isArray(value)) {
          for (const item of value) walk(item);
        } else {
          walk(value);
        }
      }
    };
    walk(condition);
    return found.find((item) => item.startsWith("idem-")) ?? null;
  }

  function extractStrings(node: unknown, out: string[] = [], seen = new Set<unknown>()): string[] {
    if (!node || typeof node !== "object" || seen.has(node)) return out;
    seen.add(node);
    if ("value" in node && typeof (node as { value?: unknown }).value === "string") {
      out.push((node as { value: string }).value);
    }
    for (const value of Object.values(node as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        for (const item of value) extractStrings(item, out, seen);
      } else {
        extractStrings(value, out, seen);
      }
    }
    return out;
  }

  const client: {
    select: () => unknown;
    insert: (table: unknown) => unknown;
    update: (table: unknown) => unknown;
    transaction: <T>(fn: (tx: unknown) => Promise<T>) => Promise<T>;
  } = {
    select: () => ({
      from: (table: unknown) => ({
        where: (condition: unknown) => {
          const strings = extractStrings(condition);
          if (table === auditLogs) {
            const key = extractIdempotencyKeyFromLogQuery(condition);
            const matched = state.audits.filter(
              (log) =>
                log.action === "event.create" &&
                key !== null &&
                log.metadata.idempotencyKey === key,
            );
            return {
              limit: () => Promise.resolve(matched),
            };
          }
          if (table === mediaAssets) {
            const matched = state.media.filter(
              (item) =>
                strings.includes(item.id) &&
                item.status === "ready" &&
                item.deletedAt === null,
            );
            return Object.assign(Promise.resolve(matched), {
              limit: () => Promise.resolve(matched.slice(0, 1)),
            });
          }
          if (table === events) {
            const active = state.events.filter((row) => row.deletedAt === null);
            const matched = active.filter((row) => {
              if (strings.includes("published")) {
                return row.status === "published";
              }
              const byId = strings.filter((s) =>
                /^[0-9a-f-]{36}$/i.test(s),
              );
              const bySlug = strings.filter(
                (s) => !/^[0-9a-f-]{36}$/i.test(s) && s !== "event.create",
              );
              if (bySlug.length > 0) {
                if (byId.length > 0) {
                  return bySlug.includes(row.slug) && !byId.includes(row.id);
                }
                return bySlug.includes(row.slug);
              }
              if (byId.length > 0) {
                return byId.includes(row.id);
              }
              return true;
            });
            return Object.assign(Promise.resolve(matched), {
              limit: () => Promise.resolve(matched.slice(0, 1)),
              orderBy: () => Promise.resolve(matched),
            });
          }
          return {
            limit: () => Promise.resolve([]),
            orderBy: () => Promise.resolve([]),
          };
        },
      }),
    }),
    insert: (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        if (table === events) {
          const now = new Date("2026-12-21T16:00:00.000Z");
          const row: EventRow = {
            id: makeEventId(),
            slug: String(values.slug),
            title: String(values.title),
            summary: String(values.summary ?? ""),
            description: String(values.description ?? ""),
            schedule: String(values.schedule ?? ""),
            importantInfo: String(values.importantInfo ?? ""),
            categoryLabel: (values.categoryLabel as string | null) ?? null,
            coverMediaId: (values.coverMediaId as string | null) ?? null,
            coverObjectPosition: String(
              values.coverObjectPosition ?? "center center",
            ),
            venueName: String(values.venueName ?? ""),
            address: String(values.address ?? ""),
            city: String(values.city ?? ""),
            state: String(values.state ?? ""),
            mapsUrl: (values.mapsUrl as string | null) ?? null,
            startsAt: (values.startsAt as Date | null) ?? null,
            endsAt: (values.endsAt as Date | null) ?? null,
            displayStartsAt: (values.displayStartsAt as Date | null) ?? null,
            displayEndsAt: (values.displayEndsAt as Date | null) ?? null,
            registrationUrl: (values.registrationUrl as string | null) ?? null,
            registrationStartsAt:
              (values.registrationStartsAt as Date | null) ?? null,
            registrationEndsAt:
              (values.registrationEndsAt as Date | null) ?? null,
            status: String(values.status ?? "draft"),
            isFeatured: Boolean(values.isFeatured),
            isFixed: Boolean(values.isFixed),
            sortOrder: Number(values.sortOrder ?? 0),
            updatedBy: (values.updatedBy as string | null) ?? null,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          };
          state.events.push(row);
          return {
            returning: () => Promise.resolve([row]),
          };
        }
        if (table === auditLogs) {
          state.audits.push({
            id: `audit-${state.audits.length + 1}`,
            actorId: (values.actorId as string | null) ?? null,
            action: String(values.action),
            entityType: String(values.entityType),
            entityId: String(values.entityId),
            requestId: String(values.requestId),
            metadata: (values.metadata as Record<string, unknown>) ?? {},
            createdAt: new Date(),
          });
          return Promise.resolve();
        }
        return Promise.resolve();
      },
    }),
    update: (table: unknown) => ({
      set: (values: Record<string, unknown>) => ({
        where: (condition: unknown) => {
          const strings = extractStrings(condition);
          if (table === events) {
            const target = state.events.find(
              (row) => row.deletedAt === null && strings.includes(row.id),
            );
            if (!target) {
              return { returning: () => Promise.resolve([]) };
            }
            Object.assign(target, values, { updatedAt: new Date() });
            return { returning: () => Promise.resolve([target]) };
          }
          return { returning: () => Promise.resolve([]) };
        },
      }),
    }),
    transaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(client),
  };

  return client as unknown as CmsDatabase;
}

function makeState() {
  return {
    events: [] as EventRow[],
    audits: [] as AuditRow[],
    media: [
      {
        id: MEDIA_ID,
        publicUrl: "https://media.servosdoespiritosanto.com/eventos/hallel.webp",
        width: 1200,
        height: 675,
        altDefault: "Capa Hallel",
        status: "ready",
        deletedAt: null,
      },
    ],
  };
}

describe("events module service", () => {
  it("creates an event and replays idempotently with the same Idempotency-Key", async () => {
    const state = makeState();
    const db = createFakeEventsDb(state);
    const input = CreateEventInputSchema.parse({
      slug: "retiro-jovem-2027",
      title: "Retiro Jovem 2027",
      coverMediaId: MEDIA_ID,
      startsAt: "2027-05-10",
      endsAt: "2027-05-12",
      status: "draft",
    });

    const first = await createAdminEvent(db, {
      data: input,
      actorId: ACTOR_ID,
      requestId: "req-1",
      idempotencyKey: "idem-retiro-1",
    });
    expect(first.replayed).toBe(false);
    expect(first.event.coverMedia?.publicUrl).toContain("hallel.webp");

    const second = await createAdminEvent(db, {
      data: input,
      actorId: ACTOR_ID,
      requestId: "req-2",
      idempotencyKey: "idem-retiro-1",
    });
    expect(second.replayed).toBe(true);
    expect(second.event.id).toBe(first.event.id);
    expect(state.events).toHaveLength(1);
  });

  it("rejects duplicate active slugs with 409 CONFLICT and allows reuse after soft delete", async () => {
    const state = makeState();
    const db = createFakeEventsDb(state);
    const first = await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "semana-jovem",
        title: "Semana Jovem",
      }),
      actorId: ACTOR_ID,
      requestId: "req-1",
    });

    await expect(
      createAdminEvent(db, {
        data: CreateEventInputSchema.parse({
          slug: "semana-jovem",
          title: "Semana Jovem Duplicada",
        }),
        actorId: ACTOR_ID,
        requestId: "req-2",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT", status: 409 });

    const other = await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "outro-evento",
        title: "Outro Evento",
      }),
      actorId: ACTOR_ID,
      requestId: "req-3",
    });
    await expect(
      updateAdminEvent(db, {
        id: other.event.id,
        data: UpdateEventInputSchema.parse({ slug: "semana-jovem" }),
        actorId: ACTOR_ID,
        requestId: "req-4",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT", status: 409 });

    await softDeleteAdminEvent(db, {
      id: first.event.id,
      actorId: ACTOR_ID,
      requestId: "req-5",
    });

    const recreated = await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "semana-jovem",
        title: "Semana Jovem Reativada",
      }),
      actorId: ACTOR_ID,
      requestId: "req-6",
    });
    expect(recreated.event.slug).toBe("semana-jovem");
  });

  it("rejects inverted dates on create and on partial PATCH merged with saved event", async () => {
    expect(() =>
      CreateEventInputSchema.parse({
        slug: "data-invertida",
        title: "Evento Invertido",
        startsAt: "2027-06-10",
        endsAt: "2027-06-09",
      }),
    ).toThrow();

    expect(() =>
      CreateEventInputSchema.parse({
        slug: "exibicao-invertida",
        title: "Exibição Invertida",
        displayStartsAt: "2027-06-10",
        displayEndsAt: "2027-06-01",
      }),
    ).toThrow();

    expect(() =>
      CreateEventInputSchema.parse({
        slug: "inscricao-invertida",
        title: "Inscrição Invertida",
        registrationStartsAt: "2027-06-10",
        registrationEndsAt: "2027-06-05",
      }),
    ).toThrow();

    const state = makeState();
    const db = createFakeEventsDb(state);
    const created = await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "retiro-datas",
        title: "Retiro Datas",
        startsAt: "2027-07-10",
        endsAt: "2027-07-12",
      }),
      actorId: ACTOR_ID,
      requestId: "req-1",
    });

    let caught: unknown;
    try {
      await updateAdminEvent(db, {
        id: created.event.id,
        data: UpdateEventInputSchema.parse({
          endsAt: "2027-07-08",
        }),
        actorId: ACTOR_ID,
        requestId: "req-2",
      });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AppApiError);
    expect((caught as AppApiError).status).toBe(400);
  });

  it("filters public events by published status and display window in America/Cuiaba", async () => {
    const state = makeState();
    const db = createFakeEventsDb(state);

    // Em 2026-12-22T02:00:00Z ainda é 2026-12-21T22:00:00-04:00 em Cuiabá!
    const nowCuiabaNight = new Date("2026-12-22T02:00:00.000Z");

    await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "visivel-hoje",
        title: "Visível Hoje",
        status: "published",
        coverMediaId: MEDIA_ID,
        displayStartsAt: "2026-12-20",
        displayEndsAt: "2026-12-21",
        startsAt: "2027-01-10",
      }),
      actorId: ACTOR_ID,
      requestId: "req-1",
    });

    await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "futuro-cuiaba",
        title: "Futuro em Cuiabá",
        status: "published",
        displayStartsAt: "2026-12-22",
      }),
      actorId: ACTOR_ID,
      requestId: "req-2",
    });

    await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "expirado-ontem",
        title: "Expirado Ontem",
        status: "published",
        displayEndsAt: "2026-12-20",
      }),
      actorId: ACTOR_ID,
      requestId: "req-3",
    });

    await createAdminEvent(db, {
      data: CreateEventInputSchema.parse({
        slug: "rascunho-oculto",
        title: "Rascunho Oculto",
        status: "draft",
      }),
      actorId: ACTOR_ID,
      requestId: "req-4",
    });

    const visible = await listPublicEvents(db, nowCuiabaNight);
    expect(visible.map((event) => event.slug)).toEqual(["visivel-hoje"]);
    expect(visible[0]?.cover).toContain("hallel.webp");

    expect(
      isEventDisplayActive(
        {
          status: "published",
          deletedAt: null,
          displayStartsAt: new Date("2026-12-22T12:00:00Z"),
          displayEndsAt: null,
        },
        nowCuiabaNight,
      ),
    ).toBe(false);
  });

  it("rejects non-UUID cursor and unknown query parameters on listAdminEvents", async () => {
    const db = createFakeEventsDb(makeState());
    const badCursor = Buffer.from(
      JSON.stringify({ updatedAt: "2026-12-21T12:00:00.000Z", id: "not-a-uuid" }),
      "utf8",
    ).toString("base64url");

    await expect(
      listAdminEvents(db, { cursor: badCursor }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    await expect(
      listAdminEvents(db, { extra: "1" } as Record<string, unknown>),
    ).rejects.toThrow();
  });
});
