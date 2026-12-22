import {
  BOOTSTRAP_SCHEMA_VERSION,
  type AdFormat,
  type AdPageKey,
  type PublicAdSlot,
  type UpdateAdSlotInput,
} from "@missao-servos/contracts";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import { adSlots, auditLogs, mediaAssets } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { toPublicAdSlot } from "./visibility";

export interface AdminAdMediaSummary {
  id: string;
  publicUrl: string;
  width: number | null;
  height: number | null;
  altDefault: string;
}

export interface AdminAdSlotView {
  id: string;
  pageKey: AdPageKey;
  label: string;
  format: AdFormat;
  isVisible: boolean;
  publishedIsVisible: boolean;
  mediaId: string;
  media: AdminAdMediaSummary;
  alt: string;
  ariaLabel: string;
  href: string;
  external: boolean;
  objectPosition: string;
  startsAt: string | null;
  endsAt: string | null;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
}

export interface PublicBootstrapV1 {
  schemaVersion: typeof BOOTSTRAP_SCHEMA_VERSION;
  generatedAt: string;
  ads: PublicAdSlot[];
}

function toAdminAdView(
  row: typeof adSlots.$inferSelect,
  mediaRow:
    | Pick<
        typeof mediaAssets.$inferSelect,
        "id" | "publicUrl" | "width" | "height" | "altDefault"
      >
    | undefined,
): AdminAdSlotView {
  if (!mediaRow) {
    throw new AppApiError(
      "INTERNAL_ERROR",
      `Mídia associada ao anúncio ${row.id} não foi encontrada.`,
    );
  }

  return {
    id: row.id,
    pageKey: row.pageKey as AdPageKey,
    label: row.label,
    format: row.format as AdFormat,
    isVisible: row.draftIsVisible,
    publishedIsVisible: row.publishedIsVisible,
    mediaId: row.draftMediaId,
    media: {
      id: mediaRow.id,
      publicUrl: mediaRow.publicUrl,
      width: mediaRow.width,
      height: mediaRow.height,
      altDefault: mediaRow.altDefault,
    },
    alt: row.draftAlt,
    ariaLabel: row.draftAriaLabel,
    href: row.draftHref,
    external: row.draftExternal,
    objectPosition: row.draftObjectPosition,
    startsAt: row.draftStartsAt ? row.draftStartsAt.toISOString() : null,
    endsAt: row.draftEndsAt ? row.draftEndsAt.toISOString() : null,
    hasUnpublishedChanges: row.hasUnpublishedChanges,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAdminAds(
  db: CmsDatabase,
): Promise<AdminAdSlotView[]> {
  const rows = await db.select().from(adSlots).orderBy(asc(adSlots.id));
  if (rows.length === 0) return [];

  const mediaIds = Array.from(new Set(rows.map((row) => row.draftMediaId)));
  const mediaRows = await db
    .select({
      id: mediaAssets.id,
      publicUrl: mediaAssets.publicUrl,
      width: mediaAssets.width,
      height: mediaAssets.height,
      altDefault: mediaAssets.altDefault,
    })
    .from(mediaAssets)
    .where(inArray(mediaAssets.id, mediaIds));

  const mediaById = new Map(mediaRows.map((m) => [m.id, m]));
  return rows.map((row) => toAdminAdView(row, mediaById.get(row.draftMediaId)));
}

export async function updateAdminAd(
  db: CmsDatabase,
  input: {
    adId: string;
    data: UpdateAdSlotInput;
    actorId: string;
    requestId: string;
  },
): Promise<AdminAdSlotView> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(adSlots)
      .where(eq(adSlots.id, input.adId))
      .limit(1);

    if (!existing) {
      throw new AppApiError("NOT_FOUND", "Espaço de anúncio não encontrado.");
    }

    const [mediaRow] = await tx
      .select({
        id: mediaAssets.id,
        publicUrl: mediaAssets.publicUrl,
        width: mediaAssets.width,
        height: mediaAssets.height,
        altDefault: mediaAssets.altDefault,
      })
      .from(mediaAssets)
      .where(
        and(
          eq(mediaAssets.id, input.data.mediaId),
          eq(mediaAssets.status, "ready"),
          isNull(mediaAssets.deletedAt),
        ),
      )
      .limit(1);

    if (!mediaRow) {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "A imagem selecionada não está disponível na biblioteca.",
      );
    }

    const visibilityChanged =
      existing.draftIsVisible !== input.data.isVisible;

    const [updated] = await tx
      .update(adSlots)
      .set({
        draftIsVisible: input.data.isVisible,
        draftMediaId: input.data.mediaId,
        draftAlt: input.data.alt,
        draftAriaLabel: input.data.ariaLabel,
        draftHref: input.data.href,
        draftExternal: input.data.external,
        draftObjectPosition: input.data.objectPosition,
        draftStartsAt: input.data.startsAt
          ? new Date(input.data.startsAt)
          : null,
        draftEndsAt: input.data.endsAt ? new Date(input.data.endsAt) : null,
        hasUnpublishedChanges: true,
        updatedBy: input.actorId,
      })
      .where(eq(adSlots.id, input.adId))
      .returning();

    if (!updated) {
      throw new AppApiError(
        "INTERNAL_ERROR",
        "Não foi possível salvar as alterações do anúncio.",
      );
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: visibilityChanged ? "ad.toggle_visibility" : "ad.update",
      entityType: "ad_slot",
      entityId: updated.id,
      requestId: input.requestId,
      metadata: {
        isVisible: input.data.isVisible,
        mediaId: input.data.mediaId,
      },
    });

    return toAdminAdView(updated, mediaRow);
  });
}

export async function promoteAdSlotsToPublished(
  db: CmsDatabase,
  input: {
    actorId: string;
    requestId: string;
  },
): Promise<number> {
  return db.transaction(async (tx) => {
    const pending = await tx
      .select()
      .from(adSlots)
      .where(eq(adSlots.hasUnpublishedChanges, true));

    if (pending.length === 0) return 0;

    for (const row of pending) {
      await tx
        .update(adSlots)
        .set({
          publishedIsVisible: row.draftIsVisible,
          publishedMediaId: row.draftMediaId,
          publishedAlt: row.draftAlt,
          publishedAriaLabel: row.draftAriaLabel,
          publishedHref: row.draftHref,
          publishedExternal: row.draftExternal,
          publishedObjectPosition: row.draftObjectPosition,
          publishedStartsAt: row.draftStartsAt,
          publishedEndsAt: row.draftEndsAt,
          hasUnpublishedChanges: false,
          updatedBy: input.actorId,
        })
        .where(eq(adSlots.id, row.id));
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "ad.publish",
      entityType: "ad_slot",
      entityId: "all",
      requestId: input.requestId,
      metadata: { count: pending.length },
    });

    return pending.length;
  });
}

export async function getPublicBootstrapV1(
  db: CmsDatabase,
  now: Date = new Date(),
): Promise<PublicBootstrapV1> {
  const rows = await db.select().from(adSlots).orderBy(asc(adSlots.id));
  if (rows.length === 0) {
    return {
      schemaVersion: BOOTSTRAP_SCHEMA_VERSION,
      generatedAt: now.toISOString(),
      ads: [],
    };
  }

  const mediaIds = Array.from(new Set(rows.map((row) => row.publishedMediaId)));
  const mediaRows = await db
    .select({
      id: mediaAssets.id,
      publicUrl: mediaAssets.publicUrl,
      width: mediaAssets.width,
      height: mediaAssets.height,
    })
    .from(mediaAssets)
    .where(inArray(mediaAssets.id, mediaIds));

  const mediaById = new Map(mediaRows.map((m) => [m.id, m]));
  const ads: PublicAdSlot[] = [];

  for (const row of rows) {
    const media = mediaById.get(row.publishedMediaId);
    if (!media) continue;
    ads.push(toPublicAdSlot(row, media, now));
  }

  return {
    schemaVersion: BOOTSTRAP_SCHEMA_VERSION,
    generatedAt: now.toISOString(),
    ads,
  };
}
