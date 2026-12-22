import {
  CONTENT_BLOCK_SCHEMAS,
  PAGE_KEYS,
  getContentBlockSchema,
  type PageKey,
} from "@missao-servos/contracts";
import { and, asc, desc, eq } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import { auditLogs, contentBlocks, contentRevisions } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";

export interface PageSummaryView {
  pageKey: PageKey;
  totalBlocks: number;
  pendingBlocks: number;
  lastUpdatedAt: string | null;
}

export interface ContentBlockView {
  id: string;
  pageKey: PageKey;
  blockKey: string;
  schemaVersion: number;
  draftData: Record<string, unknown>;
  publishedData: Record<string, unknown>;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ContentRevisionView {
  id: string;
  blockId: string;
  publishJobId: string | null;
  schemaVersion: number;
  snapshotData: Record<string, unknown>;
  publishedBy: string | null;
  createdAt: string;
}

function toBlockView(
  row: typeof contentBlocks.$inferSelect,
): ContentBlockView {
  return {
    id: row.id,
    pageKey: row.pageKey as PageKey,
    blockKey: row.blockKey,
    schemaVersion: row.schemaVersion,
    draftData: row.draftData,
    publishedData: row.publishedData,
    hasUnpublishedChanges: row.hasUnpublishedChanges,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
  };
}

export async function listPagesSummary(
  db: CmsDatabase,
): Promise<PageSummaryView[]> {
  const rows = await db
    .select({
      pageKey: contentBlocks.pageKey,
      hasUnpublishedChanges: contentBlocks.hasUnpublishedChanges,
      updatedAt: contentBlocks.updatedAt,
    })
    .from(contentBlocks);

  const grouped = new Map<
    string,
    { total: number; pending: number; lastUpdated: Date | null }
  >();

  for (const row of rows) {
    const entry = grouped.get(row.pageKey) ?? {
      total: 0,
      pending: 0,
      lastUpdated: null,
    };
    entry.total += 1;
    if (row.hasUnpublishedChanges) entry.pending += 1;
    if (!entry.lastUpdated || row.updatedAt > entry.lastUpdated) {
      entry.lastUpdated = row.updatedAt;
    }
    grouped.set(row.pageKey, entry);
  }

  return PAGE_KEYS.map((pageKey) => {
    const expectedBlocks = Object.keys(CONTENT_BLOCK_SCHEMAS[pageKey]).length;
    const entry = grouped.get(pageKey);
    return {
      pageKey,
      totalBlocks: entry?.total ?? expectedBlocks,
      pendingBlocks: entry?.pending ?? 0,
      lastUpdatedAt: entry?.lastUpdated
        ? entry.lastUpdated.toISOString()
        : null,
    };
  });
}

export async function getPageBlocks(
  db: CmsDatabase,
  pageKey: PageKey,
): Promise<ContentBlockView[]> {
  const rows = await db
    .select()
    .from(contentBlocks)
    .where(eq(contentBlocks.pageKey, pageKey))
    .orderBy(asc(contentBlocks.blockKey));

  return rows.map(toBlockView);
}

export async function updateContentBlock(
  db: CmsDatabase,
  input: {
    pageKey: PageKey;
    blockKey: string;
    rawData: unknown;
    actorId: string;
    requestId: string;
  },
): Promise<ContentBlockView> {
  const schema = getContentBlockSchema(input.pageKey, input.blockKey);
  if (!schema) {
    throw new AppApiError("NOT_FOUND", "Bloco de conteúdo não encontrado.");
  }

  const validated = schema.parse(input.rawData) as Record<string, unknown>;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: contentBlocks.id })
      .from(contentBlocks)
      .where(
        and(
          eq(contentBlocks.pageKey, input.pageKey),
          eq(contentBlocks.blockKey, input.blockKey),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new AppApiError(
        "NOT_FOUND",
        "Bloco de conteúdo não inicializado no banco de dados.",
      );
    }

    const [updated] = await tx
      .update(contentBlocks)
      .set({
        draftData: validated,
        hasUnpublishedChanges: true,
        updatedBy: input.actorId,
      })
      .where(eq(contentBlocks.id, existing.id))
      .returning();

    if (!updated) {
      throw new AppApiError(
        "INTERNAL_ERROR",
        "Não foi possível salvar o rascunho do bloco.",
      );
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "content_block.update",
      entityType: "content_block",
      entityId: `${input.pageKey}.${input.blockKey}`,
      requestId: input.requestId,
      metadata: {
        pageKey: input.pageKey,
        blockKey: input.blockKey,
      },
    });

    return toBlockView(updated);
  });
}

export async function listBlockRevisions(
  db: CmsDatabase,
  input: {
    pageKey: PageKey;
    blockKey: string;
  },
): Promise<ContentRevisionView[]> {
  if (!getContentBlockSchema(input.pageKey, input.blockKey)) {
    throw new AppApiError("NOT_FOUND", "Bloco de conteúdo não encontrado.");
  }

  const [block] = await db
    .select({ id: contentBlocks.id })
    .from(contentBlocks)
    .where(
      and(
        eq(contentBlocks.pageKey, input.pageKey),
        eq(contentBlocks.blockKey, input.blockKey),
      ),
    )
    .limit(1);

  if (!block) {
    throw new AppApiError("NOT_FOUND", "Bloco de conteúdo não encontrado.");
  }

  const rows = await db
    .select()
    .from(contentRevisions)
    .where(eq(contentRevisions.blockId, block.id))
    .orderBy(desc(contentRevisions.createdAt))
    .limit(20);

  return rows.map((row) => ({
    id: row.id,
    blockId: row.blockId,
    publishJobId: row.publishJobId,
    schemaVersion: row.schemaVersion,
    snapshotData: row.snapshotData,
    publishedBy: row.publishedBy,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function rollbackBlockToRevision(
  db: CmsDatabase,
  input: {
    pageKey: PageKey;
    blockKey: string;
    revisionId: string;
    actorId: string;
    requestId: string;
  },
): Promise<ContentBlockView> {
  const schema = getContentBlockSchema(input.pageKey, input.blockKey);
  if (!schema) {
    throw new AppApiError("NOT_FOUND", "Bloco de conteúdo não encontrado.");
  }

  return db.transaction(async (tx) => {
    const [block] = await tx
      .select({ id: contentBlocks.id })
      .from(contentBlocks)
      .where(
        and(
          eq(contentBlocks.pageKey, input.pageKey),
          eq(contentBlocks.blockKey, input.blockKey),
        ),
      )
      .limit(1);

    if (!block) {
      throw new AppApiError("NOT_FOUND", "Bloco de conteúdo não encontrado.");
    }

    // Escopo explícito por blockId evita IDOR entre blocos diferentes.
    const [revision] = await tx
      .select()
      .from(contentRevisions)
      .where(
        and(
          eq(contentRevisions.id, input.revisionId),
          eq(contentRevisions.blockId, block.id),
        ),
      )
      .limit(1);

    if (!revision) {
      throw new AppApiError(
        "NOT_FOUND",
        "Versão selecionada não foi encontrada para este bloco.",
      );
    }

    const validatedSnapshot = schema.parse(revision.snapshotData) as Record<
      string,
      unknown
    >;

    const [updated] = await tx
      .update(contentBlocks)
      .set({
        draftData: validatedSnapshot,
        hasUnpublishedChanges: true,
        updatedBy: input.actorId,
      })
      .where(eq(contentBlocks.id, block.id))
      .returning();

    if (!updated) {
      throw new AppApiError(
        "INTERNAL_ERROR",
        "Não foi possível restaurar esta versão no rascunho.",
      );
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "content_block.rollback",
      entityType: "content_block",
      entityId: `${input.pageKey}.${input.blockKey}`,
      requestId: input.requestId,
      metadata: {
        revisionId: revision.id,
      },
    });

    return toBlockView(updated);
  });
}

export async function promoteContentBlocksToPublished(
  db: CmsDatabase,
  input: {
    actorId: string;
    requestId: string;
    publishJobId?: string;
  },
): Promise<number> {
  const now = new Date();

  return db.transaction(async (tx) => {
    const pending = await tx
      .select()
      .from(contentBlocks)
      .where(eq(contentBlocks.hasUnpublishedChanges, true));

    if (pending.length === 0) return 0;

    for (const block of pending) {
      await tx
        .update(contentBlocks)
        .set({
          publishedData: block.draftData,
          hasUnpublishedChanges: false,
          publishedAt: now,
          updatedBy: input.actorId,
        })
        .where(eq(contentBlocks.id, block.id));

      await tx.insert(contentRevisions).values({
        blockId: block.id,
        publishJobId: input.publishJobId ?? null,
        schemaVersion: block.schemaVersion,
        snapshotData: block.draftData,
        publishedBy: input.actorId,
      });
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "content_block.publish",
      entityType: "content_block",
      entityId: "all",
      requestId: input.requestId,
      metadata: { count: pending.length },
    });

    return pending.length;
  });
}
