import { describe, expect, it, vi } from "vitest";
import type { CmsDatabase } from "@/db";
import { adSlots, auditLogs, contentBlocks, events } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { runScheduledPublishCron, verifyCronBearerToken } from "./cron";

const SECRET = "test-cron-secret-with-at-least-32-characters";

function createFakeCronDb(state: {
  ads: Array<{
    id: string;
    publishedStartsAt: Date | null;
    publishedEndsAt: Date | null;
  }>;
  events: Array<{
    id: string;
    displayStartsAt: Date | null;
    displayEndsAt: Date | null;
    registrationStartsAt: Date | null;
    registrationEndsAt: Date | null;
  }>;
  updatedTables?: unknown[];
  auditInserts?: Array<Record<string, unknown>>;
}): CmsDatabase {
  const client: {
    select: () => unknown;
    insert: (table: unknown) => unknown;
    update: (table: unknown) => unknown;
    transaction: <T>(fn: (tx: unknown) => Promise<T>) => Promise<T>;
  } = {
    select: () => ({
      from: (table: unknown) => {
        if (table === adSlots) {
          return Object.assign(Promise.resolve(state.ads), {
            where: () => Promise.resolve(state.ads),
          });
        }
        if (table === events) {
          return {
            where: () => Promise.resolve(state.events),
          };
        }
        return {
          where: () =>
            Object.assign(Promise.resolve([]), {
              limit: () => Promise.resolve([]),
              orderBy: () => ({
                limit: () => Promise.resolve([]),
              }),
            }),
        };
      },
    }),
    insert: (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        if (table === auditLogs) {
          state.auditInserts?.push(values);
          return Promise.resolve();
        }
        return {
          returning: () =>
            Promise.resolve([
              {
                id: "40000000-0000-4000-8000-000000000099",
                idempotencyKey: "cron-2026-12-21",
                triggerSource: "cron",
                status: "queued",
                externalDeployId: null,
                errorSummary: null,
                changesCount: Number(values.changesCount ?? 0),
                triggeredBy: null,
                createdAt: new Date("2026-12-21T04:05:00.000Z"),
                completedAt: null,
              },
            ]),
        };
      },
    }),
    update: (table: unknown) => ({
      set: () => ({
        where: () => {
          state.updatedTables?.push(table);
          return {
            returning: () =>
              Promise.resolve([
                {
                  id: "40000000-0000-4000-8000-000000000099",
                  idempotencyKey: "cron-2026-12-21",
                  triggerSource: "cron",
                  status: "triggered",
                  externalDeployId: null,
                  errorSummary: null,
                  changesCount: 0,
                  triggeredBy: null,
                  createdAt: new Date("2026-12-21T04:05:00.000Z"),
                  completedAt: new Date("2026-12-21T04:05:01.000Z"),
                },
              ]),
          };
        },
      }),
    }),
    transaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(client),
  };

  return client as unknown as CmsDatabase;
}

describe("scheduled publish cron", () => {
  it("verifies bearer token safely and rejects missing or wrong secret with 401", async () => {
    expect(verifyCronBearerToken(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(verifyCronBearerToken("Bearer wrong", SECRET)).toBe(false);
    expect(verifyCronBearerToken(null, SECRET)).toBe(false);

    const db = createFakeCronDb({ ads: [], events: [] });
    await expect(
      runScheduledPublishCron(db, {
        authHeader: null,
        expectedSecret: SECRET,
        requestId: "req-1",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });

    await expect(
      runScheduledPublishCron(db, {
        authHeader: "Bearer invalid-secret",
        expectedSecret: SECRET,
        requestId: "req-2",
      }),
    ).rejects.toBeInstanceOf(AppApiError);
  });

  it("does not trigger deploy hook when there are no scheduled transitions", async () => {
    const fetchMock = vi.fn();
    const db = createFakeCronDb({
      ads: [
        {
          id: "ad-far",
          publishedStartsAt: new Date("2027-08-01T12:00:00.000Z"),
          publishedEndsAt: new Date("2027-08-30T12:00:00.000Z"),
        },
      ],
      events: [],
    });

    const result = await runScheduledPublishCron(db, {
      authHeader: `Bearer ${SECRET}`,
      expectedSecret: SECRET,
      requestId: "req-3",
      now: new Date("2026-12-21T04:05:00.000Z"),
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
    });

    expect(result).toEqual({
      triggered: false,
      transitionsCount: 0,
      reason: "no_scheduled_transitions",
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Transição agendada para AMANHÃ em Cuiabá não deve disparar rebuild prematuro.
    const tomorrowDb = createFakeCronDb({
      ads: [
        {
          id: "ad-tomorrow",
          publishedStartsAt: new Date("2026-12-22T12:00:00.000Z"),
          publishedEndsAt: null,
        },
      ],
      events: [],
    });
    const tomorrowResult = await runScheduledPublishCron(tomorrowDb, {
      authHeader: `Bearer ${SECRET}`,
      expectedSecret: SECRET,
      requestId: "req-3b",
      now: new Date("2026-12-21T04:05:00.000Z"),
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
    });
    expect(tomorrowResult.triggered).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("triggers deploy hook once without promoting drafts when an event transitions within 24h", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("", { status: 200 }));
    const updatedTables: unknown[] = [];
    const auditInserts: Array<Record<string, unknown>> = [];
    const db = createFakeCronDb({
      ads: [],
      events: [
        {
          id: "evt-today",
          displayStartsAt: new Date("2026-12-21T12:00:00.000Z"),
          displayEndsAt: null,
          registrationStartsAt: null,
          registrationEndsAt: null,
        },
      ],
      updatedTables,
      auditInserts,
    });

    const result = await runScheduledPublishCron(db, {
      authHeader: `Bearer ${SECRET}`,
      expectedSecret: SECRET,
      requestId: "req-4",
      now: new Date("2026-12-21T04:05:00.000Z"),
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
    });

    expect(result.triggered).toBe(true);
    expect(result.transitionsCount).toBe(1);
    if (result.triggered) {
      expect(result.job.changesCount).toBe(0);
    }
    expect(updatedTables).not.toContain(contentBlocks);
    expect(updatedTables).not.toContain(adSlots);
    expect(auditInserts[0]?.metadata).toMatchObject({
      promoteDrafts: false,
      changesCount: 0,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
