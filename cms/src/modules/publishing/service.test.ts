import { describe, expect, it, vi } from "vitest";
import type { CmsDatabase } from "@/db";
import {
  adSlots,
  auditLogs,
  contentBlocks,
  contentRevisions,
  events,
  mediaAssets,
  publishJobs,
} from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { getAdminOverview, listPublishHistory, publishSite } from "./service";

type JobRow = typeof publishJobs.$inferSelect;
type BlockRow = typeof contentBlocks.$inferSelect;
type AdRow = typeof adSlots.$inferSelect;
type RevisionRow = {
  id: string;
  blockId: string;
  publishJobId: string | null;
  schemaVersion: number;
  snapshotData: Record<string, unknown>;
  publishedBy: string | null;
  createdAt: Date;
};

function createFakePublishDb(state: {
  blocks: BlockRow[];
  ads: AdRow[];
  jobs: JobRow[];
  revisions: RevisionRow[];
  audits: Array<Record<string, unknown>>;
}): CmsDatabase {
  let seq = 1;

  function extractStrings(
    node: unknown,
    out: string[] = [],
    seen = new Set<unknown>(),
  ): string[] {
    if (!node || typeof node !== "object" || seen.has(node)) return out;
    seen.add(node);
    if (
      "value" in node &&
      typeof (node as { value?: unknown }).value === "string"
    ) {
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
          if (table === publishJobs) {
            const byKey = state.jobs.filter((job) =>
              strings.includes(job.idempotencyKey),
            );
            const byStatus = state.jobs
              .filter((job) => job.status === "queued" || job.status === "triggered")
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
            const isStatusQuery =
              strings.includes("queued") || strings.includes("triggered");
            const result = isStatusQuery ? byStatus : byKey;
            return {
              limit: () => Promise.resolve(result.slice(0, 1)),
              orderBy: () => ({
                limit: () => Promise.resolve(byStatus.slice(0, 1)),
              }),
            };
          }
          if (table === contentBlocks) {
            return Promise.resolve(
              state.blocks.filter((block) => block.hasUnpublishedChanges),
            );
          }
          if (table === adSlots) {
            return Promise.resolve(
              state.ads.filter((ad) => ad.hasUnpublishedChanges),
            );
          }
          return Promise.resolve([]);
        },
      }),
    }),
    insert: (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        if (table === publishJobs) {
          const row: JobRow = {
            id: `40000000-0000-4000-8000-${String(seq++).padStart(12, "0")}`,
            idempotencyKey: String(values.idempotencyKey),
            triggerSource: String(values.triggerSource),
            status: String(values.status),
            externalDeployId: null,
            errorSummary: null,
            changesCount: Number(values.changesCount ?? 0),
            triggeredBy: (values.triggeredBy as string | null) ?? null,
            createdAt: (values.createdAt as Date) ?? new Date(),
            completedAt: null,
          };
          state.jobs.push(row);
          return {
            returning: () => Promise.resolve([row]),
          };
        }
        if (table === contentRevisions) {
          state.revisions.push({
            id: `rev-${state.revisions.length + 1}`,
            blockId: String(values.blockId),
            publishJobId: (values.publishJobId as string | null) ?? null,
            schemaVersion: Number(values.schemaVersion ?? 1),
            snapshotData: values.snapshotData as Record<string, unknown>,
            publishedBy: (values.publishedBy as string | null) ?? null,
            createdAt: new Date(),
          });
          return Promise.resolve();
        }
        if (table === auditLogs) {
          state.audits.push(values);
          return Promise.resolve();
        }
        return Promise.resolve();
      },
    }),
    update: (table: unknown) => ({
      set: (values: Record<string, unknown>) => ({
        where: (condition: unknown) => {
          const strings = extractStrings(condition);
          if (table === contentBlocks) {
            const target = state.blocks.find((b) => strings.includes(b.id));
            if (target) Object.assign(target, values);
            return Promise.resolve();
          }
          if (table === adSlots) {
            const target = state.ads.find((a) => strings.includes(a.id));
            if (target) Object.assign(target, values);
            return Promise.resolve();
          }
          if (table === publishJobs) {
            const target = state.jobs.find((j) => strings.includes(j.id));
            if (target) Object.assign(target, values);
            return {
              returning: () => Promise.resolve(target ? [target] : []),
            };
          }
          return Promise.resolve();
        },
      }),
    }),
    transaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(client),
  };

  return client as unknown as CmsDatabase;
}

function makeSeedState() {
  const now = new Date("2026-12-21T18:00:00.000Z");
  return {
    blocks: [
      {
        id: "50000000-0000-4000-8000-000000000001",
        pageKey: "home",
        blockKey: "citacao",
        schemaVersion: 1,
        draftData: { cite: "NOVO" },
        publishedData: { cite: "ANTIGO" },
        hasUnpublishedChanges: true,
        updatedBy: null,
        updatedAt: now,
        publishedAt: null,
      },
    ] as BlockRow[],
    ads: [
      {
        id: "ad-leaderboard-retiros",
        pageKey: "home",
        label: "Superbanner Retiros",
        format: "leaderboard",
        draftIsVisible: false,
        publishedIsVisible: true,
        draftMediaId: "20000000-0000-4000-8000-000000000001",
        publishedMediaId: "20000000-0000-4000-8000-000000000001",
        draftAlt: "Novo alt",
        publishedAlt: "Alt antigo",
        draftAriaLabel: "Novo aria",
        publishedAriaLabel: "Aria antigo",
        draftHref: "/cessao.html",
        publishedHref: "/cessao.html",
        draftExternal: false,
        publishedExternal: false,
        draftObjectPosition: "50% 50%",
        publishedObjectPosition: "50% 50%",
        draftStartsAt: null,
        publishedStartsAt: null,
        draftEndsAt: null,
        publishedEndsAt: null,
        hasUnpublishedChanges: true,
        updatedBy: null,
        updatedAt: now,
      },
    ] as AdRow[],
    jobs: [] as JobRow[],
    revisions: [] as RevisionRow[],
    audits: [] as Array<Record<string, unknown>>,
    now,
  };
}

describe("publishing engine service", () => {
  it("keeps drafts and records failure when the hook is invalid", async () => {
    const state = makeSeedState();
    await expect(publishSite(createFakePublishDb(state), {
      actorId: null,
      triggerSource: "manual",
      requestId: "preflight",
      idempotencyKey: "invalid-hook",
      deployHookUrl: "",
      fetchImpl: vi.fn().mockRejectedValue(new Error("unexpected request")),
    })).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
    expect(state.blocks[0]?.hasUnpublishedChanges).toBe(true);
    expect(state.ads[0]?.hasUnpublishedChanges).toBe(true);
    expect(state.revisions).toHaveLength(0);
    expect(state.jobs[0]?.status).toBe("failed");
  });

  it("atomically promotes drafts, creates revisions, and triggers deploy hook", async () => {
    const state = makeSeedState();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ job: { id: "vercel-deploy-123" }, url: "https://demo.pages.dev/" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await publishSite(createFakePublishDb(state), {
      actorId: "10000000-0000-4000-8000-000000000001",
      triggerSource: "manual",
      requestId: "req-1",
      idempotencyKey: "pub-key-1",
      deployHookUrl: "https://api.vercel.com/v1/integrations/deploy/secret-hook",
      fetchImpl: fetchMock,
      now: state.now,
    });

    expect(result.replayed).toBe(false);
    expect(result.debounced).toBe(false);
    expect(result.job.status).toBe("triggered");
    expect(result.job.changesCount).toBe(2);
    expect(state.audits.at(-1)?.metadata).toMatchObject({ buildUrl: "https://demo.pages.dev" });
    expect(result.job.externalDeployId).toBe("vercel-deploy-123");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(state.blocks[0]?.publishedData).toEqual({ cite: "NOVO" });
    expect(state.blocks[0]?.hasUnpublishedChanges).toBe(false);
    expect(state.ads[0]?.publishedIsVisible).toBe(false);
    expect(state.ads[0]?.publishedAlt).toBe("Novo alt");
    expect(state.ads[0]?.hasUnpublishedChanges).toBe(false);
    expect(state.revisions).toHaveLength(1);
  });

  it("prevents duplicate builds on idempotency replay and within 45s debounce window", async () => {
    const state = makeSeedState();
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("", { status: 200 }));

    const first = await publishSite(createFakePublishDb(state), {
      actorId: "10000000-0000-4000-8000-000000000001",
      triggerSource: "manual",
      requestId: "req-1",
      idempotencyKey: "pub-key-1",
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
      now: state.now,
    });
    expect(first.job.status).toBe("triggered");

    const replay = await publishSite(createFakePublishDb(state), {
      actorId: "10000000-0000-4000-8000-000000000001",
      triggerSource: "manual",
      requestId: "req-2",
      idempotencyKey: "pub-key-1",
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
      now: new Date(state.now.getTime() + 5_000),
    });
    expect(replay.replayed).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const debounced = await publishSite(createFakePublishDb(state), {
      actorId: "10000000-0000-4000-8000-000000000001",
      triggerSource: "manual",
      requestId: "req-3",
      idempotencyKey: "pub-key-2",
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
      now: new Date(state.now.getTime() + 10_000),
    });
    expect(debounced.debounced).toBe(true);
    expect(debounced.retryAfterSeconds).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("records status='failed' without leaking hook URL when deploy hook fails", async () => {
    const state = makeSeedState();
    const secretHookUrl =
      "https://api.vercel.com/v1/integrations/deploy/SUPER_SECRET_TOKEN";
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("boom", { status: 503 }));

    let caught: unknown;
    try {
      await publishSite(createFakePublishDb(state), {
        actorId: "10000000-0000-4000-8000-000000000001",
        triggerSource: "manual",
        requestId: "req-fail",
        idempotencyKey: "pub-key-fail",
        deployHookUrl: secretHookUrl,
        fetchImpl: fetchMock,
        now: state.now,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AppApiError);
    expect((caught as AppApiError).message).not.toContain("SUPER_SECRET_TOKEN");
    expect(state.jobs[0]?.status).toBe("failed");
    expect(state.jobs[0]?.errorSummary).toContain("HTTP 503");
    expect(state.jobs[0]?.errorSummary).not.toContain("SUPER_SECRET_TOKEN");
  });

  it("hides identity audit logs from editors in listPublishHistory and shows them to owners", async () => {
    const now = new Date("2026-12-21T18:00:00.000Z");
    const sampleAudits = [
      {
        id: "a-1",
        actorId: null,
        action: "site.publish.triggered",
        entityType: "publish",
        entityId: "40000000-0000-4000-8000-000000000001",
        requestId: "req-1",
        metadata: {},
        createdAt: now,
      },
      {
        id: "a-2",
        actorId: null,
        action: "user.update",
        entityType: "user",
        entityId: "10000000-0000-4000-8000-000000000002",
        requestId: "req-2",
        metadata: { role: "editor" },
        createdAt: now,
      },
      {
        id: "a-3",
        actorId: null,
        action: "invitation.create",
        entityType: "invitation",
        entityId: "60000000-0000-4000-8000-000000000001",
        requestId: "req-3",
        metadata: {},
        createdAt: now,
      },
    ];

    const fakeDb = {
      select: () => ({
        from: (table: unknown) => {
          if (table === publishJobs) {
            return {
              orderBy: () => ({ limit: () => Promise.resolve([]) }),
            };
          }
          if (table === auditLogs) {
            return {
              where: () => ({
                orderBy: () => ({
                  limit: () => Promise.resolve(sampleAudits),
                }),
              }),
              orderBy: () => ({
                limit: () => Promise.resolve(sampleAudits),
              }),
            };
          }
          return {
            where: () => Promise.resolve([]),
          };
        },
      }),
    } as unknown as CmsDatabase;

    const editorHistory = await listPublishHistory(fakeDb, 30, {
      includeIdentityLogs: false,
    });
    expect(editorHistory.auditLogs.map((a) => a.action)).toEqual([
      "site.publish.triggered",
    ]);

    const ownerHistory = await listPublishHistory(fakeDb, 30, {
      includeIdentityLogs: true,
    });
    expect(ownerHistory.auditLogs).toHaveLength(3);
  });

  it("allows retry after failed deploy hook and reports lastDeployFailed + eventsPendingRebuild", async () => {
    const state = makeSeedState();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("boom", { status: 503 }))
      .mockResolvedValueOnce(new Response("", { status: 200 }));

    await expect(
      publishSite(createFakePublishDb(state), {
        actorId: "10000000-0000-4000-8000-000000000001",
        triggerSource: "cron",
        promoteDrafts: false,
        requestId: "req-fail-1",
        idempotencyKey: "cron-2026-12-21",
        deployHookUrl: "https://example.com/hook",
        fetchImpl: fetchMock,
        now: state.now,
      }),
    ).rejects.toBeInstanceOf(AppApiError);
    expect(state.jobs[0]?.status).toBe("failed");

    const retry = await publishSite(createFakePublishDb(state), {
      actorId: "10000000-0000-4000-8000-000000000001",
      triggerSource: "cron",
      promoteDrafts: false,
      requestId: "req-retry-2",
      idempotencyKey: "cron-2026-12-21",
      deployHookUrl: "https://example.com/hook",
      fetchImpl: fetchMock,
      now: new Date(state.now.getTime() + 60_000),
    });
    expect(retry.replayed).toBe(false);
    expect(retry.job.status).toBe("triggered");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const lastTriggeredAt = new Date("2026-12-21T17:00:00.000Z");
    const overviewDb = {
      select: () => ({
        from: (table: unknown) => {
          if (table === contentBlocks) {
            return Promise.resolve([
              {
                pageKey: "home",
                blockKey: "hero_showcase",
                hasUnpublishedChanges: false,
                updatedAt: new Date("2026-12-21T16:00:00.000Z"),
              },
            ]);
          }
          if (table === adSlots) {
            return Promise.resolve([]);
          }
          if (table === mediaAssets) {
            return { where: () => Promise.resolve([]) };
          }
          if (table === auditLogs) {
            return {
              where: () => ({
                orderBy: () => ({ limit: () => Promise.resolve([]) }),
              }),
              orderBy: () => ({ limit: () => Promise.resolve([]) }),
            };
          }
          if (table === events) {
            return Promise.resolve([
              {
                id: "evt-1",
                title: "Retiro Jovem",
                slug: "retiro-jovem",
                status: "published",
                startsAt: new Date("2026-12-28T12:00:00.000Z"),
                isFeatured: true,
                categoryLabel: "Retiro",
                coverMediaId: null,
                updatedAt: new Date("2026-12-21T18:00:00.000Z"),
                deletedAt: null,
              },
            ]);
          }
          if (table === publishJobs) {
            return {
              orderBy: () => ({
                limit: () =>
                  Promise.resolve([
                    {
                      id: "job-fail",
                      idempotencyKey: "k",
                      triggerSource: "manual",
                      status: "failed",
                      externalDeployId: null,
                      errorSummary: "HTTP 503",
                      changesCount: 1,
                      triggeredBy: null,
                      createdAt: new Date("2026-12-21T17:30:00.000Z"),
                      completedAt: new Date("2026-12-21T17:30:01.000Z"),
                    },
                  ]),
              }),
              where: () => ({
                orderBy: () => ({
                  limit: () => Promise.resolve([{ createdAt: lastTriggeredAt }]),
                }),
              }),
            };
          }
          return Promise.resolve([]);
        },
      }),
    } as unknown as CmsDatabase;

    const overview = await getAdminOverview(overviewDb, {
      sitePublicUrl: null,
    });
    expect(overview.lastDeployFailed).toBe(true);
    expect(overview.eventsPendingRebuild).toBe(1);
    expect(overview.pagesCount).toBe(1);
    expect(overview.totalBlocksCount).toBe(1);
    expect(overview.eventsByStatus).toEqual({
      published: 1,
      draft: 0,
      archived: 0,
    });
    expect(overview.upcomingEvents).toHaveLength(1);
    expect(overview.deployStatus.state).toBe("failed");
  });
});
