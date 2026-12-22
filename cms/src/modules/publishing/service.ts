import { and, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import {
  adSlots,
  auditLogs,
  contentBlocks,
  contentRevisions,
  events,
  mediaAssets,
  publishJobs,
  users,
} from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { getOptionalSitePublicUrl, PublishEnvSchema } from "@/lib/env";
import {
  resolveDeployStatus,
  type DeployStatusView,
} from "./deploy-status";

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
  targetLabel?: string | null;
  targetHref?: string | null;
}

function mediaBasename(storageKey: string | null | undefined): string | null {
  if (!storageKey) return null;
  const parts = storageKey.split("/").filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1]! : null;
}

function enrichAuditLogTarget(
  row: typeof auditLogs.$inferSelect,
  maps: {
    eventTitles: Map<string, string>;
    adLabels: Map<string, string>;
    mediaLabels: Map<string, string>;
  },
): { targetLabel: string | null; targetHref: string | null } {
  if (row.entityType === "event") {
    const title = maps.eventTitles.get(row.entityId) ?? null;
    const isDeleted = row.action === "event.delete";
    return {
      targetLabel: title,
      targetHref: isDeleted ? "/eventos" : `/eventos/${row.entityId}`,
    };
  }
  if (row.entityType === "ad_slot") {
    return {
      targetLabel:
        row.entityId === "all"
          ? "Anúncios do site"
          : (maps.adLabels.get(row.entityId) ?? null),
      targetHref: "/anuncios",
    };
  }
  if (row.entityType === "media") {
    return {
      targetLabel: maps.mediaLabels.get(row.entityId) ?? null,
      targetHref: "/midia",
    };
  }
  return { targetLabel: null, targetHref: null };
}

async function resolveAuditTargets(
  db: Pick<CmsDatabase, "select">,
  rows: (typeof auditLogs.$inferSelect)[],
): Promise<{
  eventTitles: Map<string, string>;
  adLabels: Map<string, string>;
  mediaLabels: Map<string, string>;
}> {
  const eventIds = Array.from(
    new Set(
      rows
        .filter((r) => r.entityType === "event" && r.entityId && r.entityId !== "all")
        .map((r) => r.entityId),
    ),
  );
  const adIds = Array.from(
    new Set(
      rows
        .filter((r) => r.entityType === "ad_slot" && r.entityId && r.entityId !== "all")
        .map((r) => r.entityId),
    ),
  );
  const mediaIds = Array.from(
    new Set(
      rows
        .filter((r) => r.entityType === "media" && r.entityId && r.entityId !== "all")
        .map((r) => r.entityId),
    ),
  );

  const [eventRows, adRows, mediaRows] = await Promise.all([
    eventIds.length > 0
      ? db
          .select({ id: events.id, title: events.title })
          .from(events)
          .where(inArray(events.id, eventIds))
      : Promise.resolve([]),
    adIds.length > 0
      ? db
          .select({ id: adSlots.id, label: adSlots.label })
          .from(adSlots)
          .where(inArray(adSlots.id, adIds))
      : Promise.resolve([]),
    mediaIds.length > 0
      ? db
          .select({
            id: mediaAssets.id,
            altDefault: mediaAssets.altDefault,
            storageKey: mediaAssets.storageKey,
          })
          .from(mediaAssets)
          .where(inArray(mediaAssets.id, mediaIds))
      : Promise.resolve([]),
  ]);

  return {
    eventTitles: new Map(eventRows.map((r) => [r.id, r.title])),
    adLabels: new Map(adRows.map((r) => [r.id, r.label])),
    mediaLabels: new Map(
      mediaRows.map((r) => [
        r.id,
        r.altDefault?.trim() || mediaBasename(r.storageKey) || r.id,
      ]),
    ),
  };
}

export interface PendingBlockSummary {
  title?: string | null;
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

export interface DashboardEventSummary {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "archived";
  startsAt: string | null;
  isFeatured: boolean;
  categoryLabel: string | null;
  coverUrl: string | null;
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
  mediaCount: number;
  pagesCount: number;
  totalBlocksCount: number;
  eventsByStatus: {
    published: number;
    draft: number;
    archived: number;
  };
  upcomingEvents: DashboardEventSummary[];
  recentActivity: AuditLogView[];
  deployStatus: DeployStatusView;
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

  const hook = PublishEnvSchema.safeParse({
    SITE_DEPLOY_HOOK_URL: input.deployHookUrl ?? process.env.SITE_DEPLOY_HOOK_URL,
  });
  let txResult:
    | { kind: "unconfigured" }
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

      if (!hook.success) {
        const [failed] = await tx.insert(publishJobs).values({
          idempotencyKey: effectiveKey,
          triggerSource: input.triggerSource,
          status: "failed",
          changesCount: 0,
          triggeredBy: input.actorId,
          createdAt: now,
          completedAt: now,
          errorSummary: "SITE_DEPLOY_HOOK_URL ausente ou inválida. Rascunhos preservados.",
        }).returning();
        if (!failed) throw new AppApiError("INTERNAL_ERROR", "Falha ao registrar a publicação.");
        await tx.insert(auditLogs).values({
          actorId: input.actorId,
          action: "site.publish.failed",
          entityType: "publish",
          entityId: failed.id,
          requestId: input.requestId,
          metadata: { reason: "missing_deploy_hook" },
        });
        return { kind: "unconfigured" as const };
      }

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

  if (txResult.kind === "unconfigured" || !hook.success) {
    throw new AppApiError(
      "INTERNAL_ERROR",
      "Configure SITE_DEPLOY_HOOK_URL com um endereço HTTPS válido. Os rascunhos foram preservados.",
    );
  }
  const job = txResult.job;
  const hookUrl = hook.data.SITE_DEPLOY_HOOK_URL;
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
    let buildUrl: string | undefined;
    try {
      const parsedBody: unknown = await response.json();
      externalDeployId = extractExternalDeployId(parsedBody);
      if (parsedBody && typeof parsedBody === "object" && "url" in parsedBody &&
          typeof parsedBody.url === "string" &&
          /^https:\/\/[a-z0-9.-]+\.(pages\.dev|vercel\.app)\/?$/i.test(parsedBody.url)) {
        buildUrl = new URL(parsedBody.url).origin;
      }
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
        ...(buildUrl ? { buildUrl } : {}),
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

export async function getLatestPublishJob(
  db: CmsDatabase,
): Promise<PublishJobView | null> {
  const [lastJobRow] = await db
    .select()
    .from(publishJobs)
    .orderBy(desc(publishJobs.createdAt))
    .limit(1);

  if (!lastJobRow) return null;
  const names = await resolveActorNames(db, [lastJobRow.triggeredBy]);
  return toJobView(
    lastJobRow,
    lastJobRow.triggeredBy
      ? (names.get(lastJobRow.triggeredBy) ?? null)
      : null,
  );
}

export async function getAdminOverview(
  db: CmsDatabase,
  options?: {
    includeIdentityLogs?: boolean;
    sitePublicUrl?: string | null;
    fetchImpl?: typeof fetch;
    now?: Date;
  },
): Promise<AdminOverviewView> {
  const includeIdentityLogs = options?.includeIdentityLogs ?? false;
  const sitePublicUrl =
    options && "sitePublicUrl" in options
      ? (options.sitePublicUrl ?? null)
      : getOptionalSitePublicUrl();

  const auditQuery = includeIdentityLogs
    ? db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(12)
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
        .limit(12);

  const [
    allBlockRows,
    adRows,
    eventRows,
    lastJobRows,
    lastTriggeredRows,
    mediaRows,
    rawAuditRows,
  ] = await Promise.all([
    db
      .select({
        pageKey: contentBlocks.pageKey,
        blockKey: contentBlocks.blockKey,
        title: sql<string | null>`coalesce(
          ${contentBlocks.draftData}->>'sectionTitle', ${contentBlocks.draftData}->>'title',
          ${contentBlocks.draftData}->>'srTitle', ${contentBlocks.draftData}->>'heading'
        )`,
        hasUnpublishedChanges: contentBlocks.hasUnpublishedChanges,
        updatedAt: contentBlocks.updatedAt,
      })
      .from(contentBlocks),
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
        title: events.title,
        slug: events.slug,
        status: events.status,
        startsAt: events.startsAt,
        isFeatured: events.isFeatured,
        categoryLabel: events.categoryLabel,
        coverMediaId: events.coverMediaId,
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
    db
      .select({
        id: mediaAssets.id,
        publicUrl: mediaAssets.publicUrl,
        altDefault: mediaAssets.altDefault,
        storageKey: mediaAssets.storageKey,
      })
      .from(mediaAssets)
      .where(
        and(eq(mediaAssets.status, "ready"), isNull(mediaAssets.deletedAt)),
      ),
    auditQuery,
  ]);

  const pendingBlocks: PendingBlockSummary[] = allBlockRows
    .filter((row) => row.hasUnpublishedChanges)
    .map((row) => ({
      pageKey: row.pageKey,
      blockKey: row.blockKey,
      title: row.title,
      updatedAt: row.updatedAt.toISOString(),
    }));

  const pagesCount = new Set(allBlockRows.map((row) => row.pageKey)).size;
  const totalBlocksCount = allBlockRows.length;

  const pendingAds: PendingAdSummary[] = adRows
    .filter((row) => row.hasUnpublishedChanges)
    .map((row) => ({
      id: row.id,
      label: row.label,
      isVisible: row.draftIsVisible,
      updatedAt: row.updatedAt.toISOString(),
    }));

  const filteredAuditRows = includeIdentityLogs
    ? rawAuditRows
    : rawAuditRows.filter(
        (row) =>
          row.entityType !== "user" &&
          row.entityType !== "invitation" &&
          !row.action.startsWith("user.") &&
          !row.action.startsWith("invitation."),
      );
  const meaningfulAuditRows = filteredAuditRows.filter(
    (row) => row.action !== "site.publish.started",
  );
  const auditRows = (
    meaningfulAuditRows.length > 0 ? meaningfulAuditRows : filteredAuditRows
  ).slice(0, 8);

  const lastJobRow = lastJobRows[0] ?? null;
  const lastTriggeredAt = lastTriggeredRows[0]?.createdAt ?? null;
  const names = await resolveActorNames(db, [
    ...(lastJobRow ? [lastJobRow.triggeredBy] : []),
    ...auditRows.map((row) => row.actorId),
  ]);

  const lastPublishJob = lastJobRow
    ? toJobView(
        lastJobRow,
        lastJobRow.triggeredBy
          ? (names.get(lastJobRow.triggeredBy) ?? null)
          : null,
      )
    : null;

  const deployStatus = await resolveDeployStatus({
    lastJob: lastPublishJob
      ? {
          id: lastPublishJob.id,
          status: lastPublishJob.status,
          createdAt: lastPublishJob.createdAt,
          completedAt: lastPublishJob.completedAt,
        }
      : null,
    sitePublicUrl,
    fetchImpl: options?.fetchImpl,
    now: options?.now,
  });

  const activeEvents = eventRows.filter((row) => row.deletedAt === null);
  const eventsByStatus = {
    published: activeEvents.filter((row) => row.status === "published").length,
    draft: activeEvents.filter((row) => row.status === "draft").length,
    archived: activeEvents.filter((row) => row.status === "archived").length,
  };

  const mediaUrlById = new Map(mediaRows.map((m) => [m.id, m.publicUrl]));
  const upcomingEvents: DashboardEventSummary[] = [...activeEvents]
    .filter((row) => row.status !== "archived")
    .sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      const aTime = a.startsAt ? a.startsAt.getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.startsAt ? b.startsAt.getTime() : Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    })
    .slice(0, 5)
    .map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status as "draft" | "published" | "archived",
      startsAt: row.startsAt ? row.startsAt.toISOString() : null,
      isFeatured: row.isFeatured,
      categoryLabel: row.categoryLabel,
      coverUrl: row.coverMediaId
        ? (mediaUrlById.get(row.coverMediaId) ?? null)
        : null,
    }));

  const eventsPendingRebuild = eventRows.filter((row) => {
    const affectsPublicSite =
      row.status === "published" || row.deletedAt !== null;
    if (!affectsPublicSite) return false;
    return !lastTriggeredAt || row.updatedAt.getTime() > lastTriggeredAt.getTime();
  }).length;

  const overviewTargetMaps = {
    eventTitles: new Map(eventRows.map((row) => [row.id, row.title])),
    adLabels: new Map(adRows.map((row) => [row.id, row.label])),
    mediaLabels: new Map(
      mediaRows.map((row) => {
        const alt =
          typeof row.altDefault === "string" ? row.altDefault.trim() : "";
        const base = mediaBasename(row.storageKey);
        return [row.id, alt || base || row.id];
      }),
    ),
  };

  const recentActivity: AuditLogView[] = auditRows.map((row) => {
    const { targetLabel, targetHref } = enrichAuditLogTarget(
      row,
      overviewTargetMaps,
    );
    return {
      id: row.id,
      actorId: row.actorId,
      actorName: row.actorId ? (names.get(row.actorId) ?? null) : null,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      requestId: row.requestId,
      metadata: row.metadata,
      createdAt: row.createdAt.toISOString(),
      targetLabel,
      targetHref,
    };
  });

  return {
    pendingCount: pendingBlocks.length + pendingAds.length,
    pendingBlocks,
    pendingAds,
    activeAdsCount: adRows.filter((row) => row.draftIsVisible).length,
    totalAdsCount: adRows.length,
    publishedEventsCount: eventsByStatus.published,
    eventsPendingRebuild,
    lastDeployFailed: lastPublishJob?.status === "failed",
    lastPublishJob,
    mediaCount: mediaRows.length,
    pagesCount,
    totalBlocksCount,
    eventsByStatus,
    upcomingEvents,
    recentActivity,
    deployStatus,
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

  const [names, targetMaps] = await Promise.all([
    resolveActorNames(db, [
      ...jobRows.map((row) => row.triggeredBy),
      ...auditRows.map((row) => row.actorId),
    ]),
    resolveAuditTargets(db, auditRows),
  ]);

  return {
    jobs: jobRows.map((row) =>
      toJobView(
        row,
        row.triggeredBy ? (names.get(row.triggeredBy) ?? null) : null,
      ),
    ),
    auditLogs: auditRows.map((row) => {
      const { targetLabel, targetHref } = enrichAuditLogTarget(row, targetMaps);
      return {
        id: row.id,
        actorId: row.actorId,
        actorName: row.actorId ? (names.get(row.actorId) ?? null) : null,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        requestId: row.requestId,
        metadata: row.metadata,
        createdAt: row.createdAt.toISOString(),
        targetLabel,
        targetHref,
      };
    }),
  };
}
