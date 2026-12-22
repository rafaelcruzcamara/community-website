import { describe, expect, it, vi } from "vitest";
import { GET as getPageRoute } from "@/app/api/v1/admin/pages/[pageKey]/route";
import { POST as rollbackRoute } from "@/app/api/v1/admin/pages/[pageKey]/blocks/[blockKey]/rollback/route";
import type { CmsDatabase } from "@/db";
import { AppApiError } from "@/lib/api-error";
import {
  promoteContentBlocksToPublished,
  rollbackBlockToRevision,
  updateContentBlock,
} from "./service";

const mockRequireRole = vi.fn();
const mockAssertOrigin = vi.fn();

vi.mock("@/modules/identity/guards", () => ({
  requireRole: (...args: unknown[]) => mockRequireRole(...args),
}));

vi.mock("@/modules/identity/csrf", () => ({
  assertAdminMutationOrigin: (...args: unknown[]) => mockAssertOrigin(...args),
}));

const ACTOR_ID = "10000000-0000-4000-8000-000000000001";
const BLOCK_ID = "30000000-0000-4000-8000-000000000001";
const REV_ID = "40000000-0000-4000-8000-000000000001";

function makeInMemoryBlockDb() {
  const initialData: Record<string, unknown> = {
    opening: "É a salvação dos homens.",
    middle: "Ela suscita a fé.",
    highlight: "Enfim, ela é a Verdade.",
    closing: "Consagre toda a sua vida.",
    cite: "— Evangelii Nuntiandi, 5",
  };

  const blockRow = {
    id: BLOCK_ID,
    pageKey: "home",
    blockKey: "citacao",
    schemaVersion: 1,
    draftData: { ...initialData },
    publishedData: { ...initialData },
    hasUnpublishedChanges: false,
    updatedBy: ACTOR_ID,
    updatedAt: new Date("2026-12-21T16:00:00.000Z"),
    publishedAt: new Date("2026-12-21T16:00:00.000Z"),
  };

  const revisions: Array<{
    id: string;
    blockId: string;
    publishJobId: string | null;
    schemaVersion: number;
    snapshotData: Record<string, unknown>;
    publishedBy: string | null;
    createdAt: Date;
  }> = [];

  const auditEntries: unknown[] = [];

  const tx = {
    select: () => ({
      from: () => ({
        where: () => {
          const promise = Promise.resolve([blockRow]);
          return Object.assign(promise, {
            limit: async () =>
              revisions.length > 0 && selectToggle++ % 2 === 1
                ? [revisions[0]]
                : [blockRow],
          });
        },
      }),
    }),
    update: () => ({
      set: (values: Record<string, unknown>) => ({
        where: () => {
          Object.assign(blockRow, values);
          return {
            returning: async () => [blockRow],
          };
        },
      }),
    }),
    insert: () => ({
      values: async (values: Record<string, unknown>) => {
        if ("snapshotData" in values) {
          revisions.push({
            id: REV_ID,
            blockId: String(values.blockId),
            publishJobId: null,
            schemaVersion: Number(values.schemaVersion),
            snapshotData: values.snapshotData as Record<string, unknown>,
            publishedBy: String(values.publishedBy),
            createdAt: new Date(),
          });
        } else {
          auditEntries.push(values);
        }
      },
    }),
  };

  let selectToggle = 0;

  const db = {
    transaction: async <T>(fn: (trx: typeof tx) => Promise<T>) => fn(tx),
  };

  return {
    db: db as unknown as CmsDatabase,
    blockRow,
    revisions,
    auditEntries,
  };
}

describe("content blocks service", () => {
  it("saves valid draft without mutating publishedData, records revision on publish, and rolls back", async () => {
    const { db, blockRow, revisions, auditEntries } = makeInMemoryBlockDb();

    // 1. Update draft
    const updated = await updateContentBlock(db, {
      pageKey: "home",
      blockKey: "citacao",
      rawData: {
        opening: "Novo trecho inicial.",
        middle: "Trecho do meio.",
        highlight: "Verdade que liberta.",
        closing: "Fechamento.",
        cite: "— Evangelii Nuntiandi, 5",
      },
      actorId: ACTOR_ID,
      requestId: "req_1",
    });

    expect(updated.hasUnpublishedChanges).toBe(true);
    expect(updated.draftData.highlight).toBe("Verdade que liberta.");
    expect(updated.publishedData.highlight).toBe("Enfim, ela é a Verdade.");
    expect(auditEntries[0]).toMatchObject({ action: "content_block.update" });

    // 2. Publish creates revision snapshot
    const publishedCount = await promoteContentBlocksToPublished(db, {
      actorId: ACTOR_ID,
      requestId: "req_2",
    });
    expect(publishedCount).toBe(1);
    expect(revisions).toHaveLength(1);
    expect(blockRow.publishedData.highlight).toBe("Verdade que liberta.");

    // 3. Rollback restores snapshot into draft
    const rolledBack = await rollbackBlockToRevision(db, {
      pageKey: "home",
      blockKey: "citacao",
      revisionId: REV_ID,
      actorId: ACTOR_ID,
      requestId: "req_3",
    });
    expect(rolledBack.hasUnpublishedChanges).toBe(true);
    expect(rolledBack.draftData.highlight).toBe("Verdade que liberta.");
  });

  it("rejects unknown fields, unsafe URLs, oversized strings, and raw HTML in FAQ", async () => {
    const { db } = makeInMemoryBlockDb();

    await expect(
      updateContentBlock(db, {
        pageKey: "home",
        blockKey: "citacao",
        rawData: {
          opening: "ok",
          middle: "ok",
          highlight: "ok",
          closing: "ok",
          cite: "ok",
          extraField: true,
        },
        actorId: ACTOR_ID,
        requestId: "req_bad_1",
      }),
    ).rejects.toThrow();

    await expect(
      updateContentBlock(db, {
        pageKey: "home",
        blockKey: "boletim",
        rawData: {
          sectionTitle: "Boletim",
          items: [
            {
              id: "item-1",
              title: "x".repeat(43),
              tag: "Agenda",
              href: "javascript:alert(1)",
            },
          ],
        },
        actorId: ACTOR_ID,
        requestId: "req_bad_2",
      }),
    ).rejects.toThrow();

    await expect(
      updateContentBlock(db, {
        pageKey: "cessao",
        blockKey: "faq",
        rawData: {
          title: "FAQ",
          subtitle: "Sub",
          items: [
            {
              id: "item-1",
              question: "Pergunta?",
              paragraphs: [
                {
                  segments: [{ text: "Até <strong>80</strong> pessoas" }],
                },
              ],
            },
          ],
        },
        actorId: ACTOR_ID,
        requestId: "req_bad_3",
      }),
    ).rejects.toThrow();

    await expect(
      updateContentBlock(db, {
        pageKey: "home",
        blockKey: "__proto__",
        rawData: {},
        actorId: ACTOR_ID,
        requestId: "req_bad_4",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});

describe("content block route auth guards", () => {
  it("returns 401 without session on GET /api/v1/admin/pages/[pageKey]", async () => {
    mockRequireRole.mockRejectedValueOnce(
      new AppApiError("UNAUTHENTICATED", "Faça login."),
    );
    const res = await getPageRoute(
      new Request("http://localhost:3000/api/v1/admin/pages/home"),
      { params: Promise.resolve({ pageKey: "home" }) },
    );
    expect(res.status).toBe(401);
  });

  it("returns 403 for editor on POST rollback", async () => {
    mockAssertOrigin.mockImplementationOnce(() => {});
    mockRequireRole.mockRejectedValueOnce(
      new AppApiError("FORBIDDEN", "Acesso restrito."),
    );
    const res = await rollbackRoute(
      new Request(
        "http://localhost:3000/api/v1/admin/pages/home/blocks/citacao/rollback",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revisionId: REV_ID }),
        },
      ),
      { params: Promise.resolve({ pageKey: "home", blockKey: "citacao" }) },
    );
    expect(res.status).toBe(403);
  });
});
