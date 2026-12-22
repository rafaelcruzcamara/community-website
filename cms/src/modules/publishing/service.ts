import { and, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import {
  adSlots,
  auditLogs,
  contentBlocks,
  contentRevisions,
  events,
  publishJobs,
  users,
} from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { getPublishEnv } from "@/lib/env";

export const PUBLISH_DEBOUNCE_MS = 45_000;
const DEPLOY_HOOK_TIMEOUT_MS = 15_000;

export type PublishTriggerSource = "manual" | "cron" | "rollback";
export type PublishJobStatus = "queued" | "triggered" | "failed";

export interface PublishJobView {
  id: string;
  idempotencyKey: string;
  triggerSource: PublishTriggerSource;
  status: PublishJobStatus;
  externalDeployId: string | null;
  errorSummary: string | null;
  changesCount: number;
  triggeredBy: string | null;
  triggeredByName: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface AuditLogView {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: string;
  requestId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface PendingBlockSummary {
  pageKey: string;
  blockKey: string;
  updatedAt: string;
}

export interface PendingAdSummary {
  id: string;
  label: string;
  isVisible: boolean;
  updatedAt: string;
}

export interface AdminOverviewView {
  pendingCount: number;
  pendingBlocks: PendingBlockSummary[];
  pendingAds: PendingAdSummary[];
  activeAdsCount: number;
  totalAdsCount: number;
  publishedEventsCount: number;
  eventsPendingRebuild: number;
  lastDeployFailed: boolean;
  lastPublishJob: PublishJobView | null;
}

export interface PublishSiteResult {
  job: PublishJobView;
  replayed: boolean;
  debounced: boolean;
  retryAfterSeconds: number;
}

function toJobView(
  row: typeof publishJobs.$inferSelect,
  actorName: string | null = null,
): PublishJobView {
  return {
    id: row.id,
    idempotencyKey: row.idempotencyKey,
    triggerSource: row.triggerSource as PublishTriggerSource,
    status: row.status as PublishJobStatus,
    externalDeployId: row.externalDeployId,
    errorSummary: row.errorSummary,
    changesCount: row.changesCount,
    triggeredBy: row.triggeredBy,
    triggeredByName: actorName,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

function extractExternalDeployId(body: unknown): string | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const record = body as Record<string, unknown>;
  if (
    record.job &&
    typeof record.job === "object" &&
    !Array.isArray(record.job) &&
    typeof (record.job as Record<string, unknown>).id === "string"
  ) {
    return (record.job as Record<string, unknown>).id as string;
  }
  if (typeof record.id === "string" && record.id.trim()) {
    return record.id.trim();
  }
  if (typeof record.deploy_id === "string" && record.deploy_id.trim()) {
    return record.deploy_id.trim();
  }
  return null;
}

async function resolveActorNames(
  db: Pick<CmsDatabase, "select">,
  ids: (string | null)[],
): Promise<Map<string, string>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string => typeof id === "string")),
  );
  if (uniqueIds.length === 0) return new Map();

  const rows = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(inArray(users.id, uniqueIds));

  return new Map(rows.map((row) => [row.id, row.name]));
}

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  const causeCode = (error as { cause?: { code?: unknown } }).cause?.code;
  return code === "23505" || causeCode === "23505";
}

export async function publishSite(
  db: CmsDatabase,
  input: {
    actorId: string | null;
    triggerSource: PublishTriggerSource;
    requestId: string;
    idempotencyKey: string;
    promoteDrafts?: boolean;
    deployHookUrl?: string;
    fetchImpl?: typeof fetch;
    now?: Date;
  },
): Promise<PublishSiteResult> {
  const now = input.now ?? new Date();
  const shouldPromoteDrafts =
    input.promoteDrafts ?? input.triggerSource !== "cron";
  const normalizedKey = input.idempotencyKey.trim();
  if (!normalizedKey || normalizedKey.length > 120) {
    throw new AppApiError(
      "VALIDATION_ERROR",
      "Chave de idempotência inválida para publicação.",
    );
  }

  let txResult:
    | {
        kind: "replay";
        job: typeof publishJobs.$inferSelect;
      }
    | {
        kind: "debounced";
        job: typeof publishJobs.$inferSelect;
        retryAfterSeconds: number;
      }
    | {
        kind: "created";
        job: typeof publishJobs.$inferSelect;
      };

  try {
    txResult = await db.transaction(async (tx) => {
      // Advisory lock serializa idempotência e debounce sob chamadas concorrentes.
      if (typeof (tx as { execute?: unknown }).execute === "function") {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(741001)`);
      }

      // 1) Idempotência: mesma chave retorna o job já registrado, exceto se falhou
      //    (permitindo nova tentativa no mesmo dia / retry manual preservando histórico).
      const [existingByKey] = await tx
        .select()
        .from(publishJobs)
        .where(eq(publishJobs.idempotencyKey, normalizedKey))
        .limit(1);

      if (existingByKey && existingByKey.status !== "failed") {
        return { kind: "replay" as const, job: existingByKey };
      }

      // 2) Debounce (45s): cliques repetidos não disparam builds duplicados.
      const [latestActive] = await tx
        .select()
        .from(publishJobs)
        .where(inArray(publishJobs.status, ["queued", "triggered"]))
        .orderBy(desc(publishJobs.createdAt))
        .limit(1);

      if (latestActive) {
        const elapsedMs = now.getTime() - latestActive.createdAt.getTime();
        if (elapsedMs >= 0 && elapsedMs < PUBLISH_DEBOUNCE_MS) {
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((PUBLISH_DEBOUNCE_MS - elapsedMs) / 1000),
          );
          return {
            kind: "debounced" as const,
            job: latestActive,
            retryAfterSeconds,
          };
        }
      }

      const effectiveKey =
        existingByKey?.status === "failed"
          ? `${normalizedKey}:retry:${now.getTime()}`.slice(0, 120)
          : normalizedKey;

      // 3) Promoção atômica de draft_* -> published_* + revisões + publish_job
      //    (somente quando shouldPromoteDrafts === true; cron nunca promove rascunhos).
      const [pendingBlocks, pendingAds] = shouldPromoteDrafts
        ? await Promise.all([
            tx
              .select()
              .from(contentBlocks)
              .where(eq(contentBlocks.hasUnpublishedChanges, true)),
            tx
              .select()
              .from(adSlots)
              .where(eq(adSlots.hasUnpublishedChanges, true)),
          ])
        : [[], []];

      const changesCount = pendingBlocks.length + pendingAds.length;

      const [createdJob] = await tx
        .insert(publishJobs)
        .values({
          idempotencyKey: effectiveKey,
          triggerSource: input.triggerSource,
          status: "queued",
          changesCount,
          triggeredBy: input.actorId,
          createdAt: now,
        })
        .returning();

      if (!createdJob) {
        throw new AppApiError(
          "INTERNAL_ERROR",
          "Não foi possível iniciar o registro de publicação.",
        );
      }

      if (shouldPromoteDrafts) {
        for (const block of pendingBlocks) {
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
            publishJobId: createdJob.id,
            schemaVersion: block.schemaVersion,
            snapshotData: block.draftData,
            publishedBy: input.actorId,
          });
        }

        for (const ad of pendingAds) {
          await tx
            .update(adSlots)
            .set({
              publishedIsVisible: ad.draftIsVisible,
              publishedMediaId: ad.draftMediaId,
              publishedAlt: ad.draftAlt,
              publishedAriaLabel: ad.draftAriaLabel,
              publishedHref: ad.draftHref,
              publishedExternal: ad.draftExternal,
              publishedObjectPosition: ad.draftObjectPosition,
              publishedStartsAt: ad.draftStartsAt,
              publishedEndsAt: ad.draftEndsAt,
              hasUnpublishedChanges: false,
              updatedBy: input.actorId,
            })
            .where(eq(adSlots.id, ad.id));
        }
      }

      await tx.insert(auditLogs).values({
        actorId: input.actorId,
        action: "site.publish.started",
        entityType: "publish",
        entityId: createdJob.id,
        requestId: input.requestId,
        metadata: {
          changesCount,
          triggerSource: input.triggerSource,
          blocksCount: pendingBlocks.length,
          adsCount: pendingAds.length,
          promoteDrafts: shouldPromoteDrafts,
          ...(existingByKey?.status === "failed" ? { retryOf: existingByKey.id } : {}),
        },
      });

      return { kind: "created" as const, job: createdJob };
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      const [existing] = await db
        .select()
        .from(publishJobs)
        .where(eq(publishJobs.idempotencyKey, normalizedKey))
        .limit(1);
      if (existing) {
        return {
          job: toJobView(existing),
          replayed: true,
          debounced: false,
          retryAfterSeconds: 0,
        };
      }
    }
    throw error;
  }

  if (txResult.kind === "replay") {
    return {
      job: toJobView(txResult.job),
      replayed: true,
      debounced: false,
      retryAfterSeconds: 0,
    };
  }

  if (txResult.kind === "debounced") {
    return {
      job: toJobView(txResult.job),
      replayed: false,
      debounced: true,
      retryAfterSeconds: txResult.retryAfterSeconds,
    };
  }

  const job = txResult.job;

  // 4) Disparo server-side do Deploy Hook (nunca expor a URL em respostas ou logs).
  let hookUrl: string;
  try {
    hookUrl = input.deployHookUrl ?? getPublishEnv().SITE_DEPLOY_HOOK_URL;
  } catch {
    const errorSummary = "Deploy Hook não configurado no servidor.";
    await db
      .update(publishJobs)
      .set({
        status: "failed",
        errorSummary,
        completedAt: new Date(),
      })
      .where(eq(publishJobs.id, job.id));

    await db.insert(auditLogs).values({
      actorId: input.actorId,
      action: "site.publish.failed",
      entityType: "publish",
      entityId: job.id,
      requestId: input.requestId,
      metadata: { reason: "missing_deploy_hook" },
    });

    throw new AppApiError(
      "INTERNAL_ERROR",
      "As alterações foram salvas, mas o endereço de publicação do site não está configurado no servidor.",
    );
  }

  const fetchImpl = input.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(hookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(DEPLOY_HOOK_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorSummary = `Serviço de publicação respondeu HTTP ${response.status}.`;
      await db
        .update(publishJobs)
        .set({
          status: "failed",
          errorSummary,
          completedAt: new Date(),
        })
        .where(eq(publishJobs.id, job.id));

      await db.insert(auditLogs).values({
        actorId: input.actorId,
        action: "site.publish.failed",
        entityType: "publish",
        entityId: job.id,
        requestId: input.requestId,
        metadata: { statusCode: response.status },
      });

      throw new AppApiError(
        "INTERNAL_ERROR",
        "As alterações foram gravadas, mas não foi possível iniciar a atualização do site público. Tente publicar novamente em alguns instantes.",
      );
    }

    let externalDeployId: string | null = null;
    try {
      const parsedBody: unknown = await response.json();
      externalDeployId = extractExternalDeployId(parsedBody);
    } catch {
      // Alguns deploy hooks respondem corpo vazio ou texto simples.
    }

    const completedAt = new Date();
    const [updatedJob] = await db
      .update(publishJobs)
      .set({
        status: "triggered",
        externalDeployId,
        completedAt,
      })
      .where(eq(publishJobs.id, job.id))
      .returning();

    await db.insert(auditLogs).values({
      actorId: input.actorId,
      action: "site.publish.triggered",
      entityType: "publish",
      entityId: job.id,
      requestId: input.requestId,
      metadata: {
        changesCount: job.changesCount,
        triggerSource: input.triggerSource,
      },
    });

    return {
      job: toJobView(
        updatedJob ?? { ...job, status: "triggered", externalDeployId, completedAt },
      ),
      replayed: false,
      debounced: false,
      retryAfterSeconds: 0,
    };
  } catch (error) {
    if (error instanceof AppApiError) {
      throw error;
    }

    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    const errorSummary = isTimeout
      ? "Tempo limite excedido ao acionar a atualização do site."
      : "Falha de conexão ao acionar a atualização do site.";

    await db
      .update(publishJobs)
      .set({
        status: "failed",
        errorSummary,
        completedAt: new Date(),
      })
      .where(eq(publishJobs.id, job.id));

    await db.insert(auditLogs).values({
      actorId: input.actorId,
      action: "site.publish.failed",
      entityType: "publish",
      entityId: job.id,
      requestId: input.requestId,
      metadata: { reason: isTimeout ? "timeout" : "network" },
    });

    throw new AppApiError(
      "INTERNAL_ERROR",
      "As alterações foram gravadas, mas não foi possível iniciar a atualização do site público. Tente publicar novamente em alguns instantes.",
    );
  }
}

export async function getAdminOverview(
  db: CmsDatabase,
): Promise<AdminOverviewView> {
  const [blockRows, adRows, eventRows, lastJobRows, lastTriggeredRows] =
    await Promise.all([
      db
        .select({
          pageKey: contentBlocks.pageKey,
          blockKey: contentBlocks.blockKey,
          updatedAt: contentBlocks.updatedAt,
        })
        .from(contentBlocks)
        .where(eq(contentBlocks.hasUnpublishedChanges, true)),
      db
        .select({
          id: adSlots.id,
          label: adSlots.label,
          draftIsVisible: adSlots.draftIsVisible,
          hasUnpublishedChanges: adSlots.hasUnpublishedChanges,
          updatedAt: adSlots.updatedAt,
        })
        .from(adSlots),
      db
        .select({
          id: events.id,
          status: events.status,
          updatedAt: events.updatedAt,
          deletedAt: events.deletedAt,
        })
        .from(events),
      db
        .select()
        .from(publishJobs)
        .orderBy(desc(publishJobs.createdAt))
        .limit(1),
      db
        .select({
          createdAt: publishJobs.createdAt,
        })
        .from(publishJobs)
        .where(eq(publishJobs.status, "triggered"))
        .orderBy(desc(publishJobs.createdAt))
        .limit(1),
    ]);

  const pendingBlocks: PendingBlockSummary[] = blockRows.map((row) => ({
    pageKey: row.pageKey,
    blockKey: row.blockKey,
    updatedAt: row.updatedAt.toISOString(),
  }));

  const pendingAds: PendingAdSummary[] = adRows
    .filter((row) => row.hasUnpublishedChanges)
    .map((row) => ({
      id: row.id,
      label: row.label,
      isVisible: row.draftIsVisible,
      updatedAt: row.updatedAt.toISOString(),
    }));

  const lastJobRow = lastJobRows[0] ?? null;
  const lastTriggeredAt = lastTriggeredRows[0]?.createdAt ?? null;
  let lastPublishJob: PublishJobView | null = null;
  if (lastJobRow) {
    const names = await resolveActorNames(db, [lastJobRow.triggeredBy]);
    lastPublishJob = toJobView(
      lastJobRow,
      lastJobRow.triggeredBy
        ? (names.get(lastJobRow.triggeredBy) ?? null)
        : null,
    );
  }

  const publishedEventsCount = eventRows.filter(
    (row) => row.status === "published" && row.deletedAt === null,
  ).length;

  const eventsPendingRebuild = eventRows.filter((row) => {
    const affectsPublicSite =
      row.status === "published" || row.deletedAt !== null;
    if (!affectsPublicSite) return false;
    return !lastTriggeredAt || row.updatedAt.getTime() > lastTriggeredAt.getTime();
  }).length;

  return {
    pendingCount: pendingBlocks.length + pendingAds.length,
    pendingBlocks,
    pendingAds,
    activeAdsCount: adRows.filter((row) => row.draftIsVisible).length,
    totalAdsCount: adRows.length,
    publishedEventsCount,
    eventsPendingRebuild,
    lastDeployFailed: lastPublishJob?.status === "failed",
    lastPublishJob,
  };
}

export async function listPublishHistory(
  db: CmsDatabase,
  limit = 30,
  options?: { includeIdentityLogs?: boolean },
): Promise<{ jobs: PublishJobView[]; auditLogs: AuditLogView[] }> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
  const includeIdentityLogs = options?.includeIdentityLogs ?? false;

  const auditQuery = includeIdentityLogs
    ? db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(safeLimit)
    : db
        .select()
        .from(auditLogs)
        .where(
          and(
            ne(auditLogs.entityType, "user"),
            ne(auditLogs.entityType, "invitation"),
          ),
        )
        .orderBy(desc(auditLogs.createdAt))
        .limit(safeLimit);

  const [jobRows, rawAuditRows] = await Promise.all([
    db
      .select()
      .from(publishJobs)
      .orderBy(desc(publishJobs.createdAt))
      .limit(safeLimit),
    auditQuery,
  ]);

  const auditRows = includeIdentityLogs
    ? rawAuditRows
    : rawAuditRows.filter(
        (row) =>
          row.entityType !== "user" &&
          row.entityType !== "invitation" &&
          !row.action.startsWith("user.") &&
          !row.action.startsWith("invitation."),
      );

  const names = await resolveActorNames(db, [
    ...jobRows.map((row) => row.triggeredBy),
    ...auditRows.map((row) => row.actorId),
  ]);

  return {
    jobs: jobRows.map((row) =>
      toJobView(
        row,
        row.triggeredBy ? (names.get(row.triggeredBy) ?? null) : null,
      ),
    ),
    auditLogs: auditRows.map((row) => ({
      id: row.id,
      actorId: row.actorId,
      actorName: row.actorId ? (names.get(row.actorId) ?? null) : null,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      requestId: row.requestId,
      metadata: row.metadata,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
