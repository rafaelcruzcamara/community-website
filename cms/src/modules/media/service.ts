import {
  MEDIA_MAX_IMAGE_BYTES,
  MEDIA_MAX_VIDEO_BYTES,
  type MediaAsset,
  type MediaFolder,
  type MediaKind,
  type MediaMimeType,
  type MediaPresignInput,
  type MediaStatus,
  type MediaUpdateInput,
} from "@missao-servos/contracts";
import { and, desc, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import {
  adSlots,
  auditLogs,
  contentBlocks,
  contentRevisions,
  events,
  mediaAssets,
} from "@/db/schema";
import { AppApiError, type ApiErrorDetail } from "@/lib/api-error";
import { extensionForMime, inspectMediaBuffer } from "./magic-bytes";
import type { MediaStorageClient, UploadMethod } from "./storage";

const PRESIGN_EXPIRES_IN_SECONDS = 300;
const MAGIC_BYTES_READ_LIMIT = 65_536;

const VALID_STORED_FORMATS_BY_MIME: Record<string, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
  "video/mp4": ["mp4"],
};

export interface PresignUploadResult {
  mediaId: string;
  uploadMethod: UploadMethod;
  uploadUrl: string;
  uploadFields?: Record<string, string>;
  storageKey: string;
  expiresInSeconds: number;
}

export interface MediaListResult {
  items: MediaAsset[];
  nextCursor: string | null;
}

function toMediaAssetView(row: typeof mediaAssets.$inferSelect): MediaAsset {
  return {
    id: row.id,
    storageKey: row.storageKey,
    publicUrl: row.publicUrl,
    folder: row.folder as MediaFolder,
    kind: row.kind as MediaKind,
    mimeType: row.mimeType as MediaMimeType,
    sizeBytes: row.sizeBytes,
    width: row.width,
    height: row.height,
    durationMs: row.durationMs,
    altDefault: row.altDefault,
    status: row.status as MediaStatus,
    uploadedBy: row.uploadedBy,
    createdAt: row.createdAt.toISOString(),
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

function escapeLikePattern(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

function maxBytesForKind(kind: MediaKind): number {
  return kind === "image" ? MEDIA_MAX_IMAGE_BYTES : MEDIA_MAX_VIDEO_BYTES;
}

export async function createPresignedUpload(
  db: CmsDatabase,
  storage: MediaStorageClient,
  input: {
    data: MediaPresignInput;
    actorId: string;
    requestId: string;
  },
): Promise<PresignUploadResult> {
  const mediaId = crypto.randomUUID();
  const ext = extensionForMime(input.data.mimeType);
  const storageKey = `${input.data.folder}/${mediaId}.${ext}`;
  const publicUrl = storage.buildPublicUrl
    ? storage.buildPublicUrl(storageKey, input.data.kind)
    : `${storage.publicBaseUrl}/${storageKey}`;

  await db.transaction(async (tx) => {
    await tx.insert(mediaAssets).values({
      id: mediaId,
      storageKey,
      publicUrl,
      folder: input.data.folder,
      kind: input.data.kind,
      mimeType: input.data.mimeType,
      sizeBytes: input.data.sizeBytes,
      altDefault: input.data.altDefault,
      status: "pending",
      uploadedBy: input.actorId,
    });

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.presign",
      entityType: "media",
      entityId: mediaId,
      requestId: input.requestId,
      metadata: {
        folder: input.data.folder,
        kind: input.data.kind,
        mimeType: input.data.mimeType,
        sizeBytes: input.data.sizeBytes,
      },
    });
  });

  let uploadMethod: UploadMethod = "PUT";
  let uploadUrl: string;
  let uploadFields: Record<string, string> | undefined;

  if (storage.createUploadTarget) {
    const target = await storage.createUploadTarget({
      key: storageKey,
      kind: input.data.kind,
      contentType: input.data.mimeType,
      contentLength: input.data.sizeBytes,
      expiresInSeconds: PRESIGN_EXPIRES_IN_SECONDS,
    });
    uploadMethod = target.uploadMethod;
    uploadUrl = target.uploadUrl;
    uploadFields = target.uploadFields;
  } else if (storage.createPresignedPutUrl) {
    uploadUrl = await storage.createPresignedPutUrl({
      key: storageKey,
      contentType: input.data.mimeType,
      contentLength: input.data.sizeBytes,
      expiresInSeconds: PRESIGN_EXPIRES_IN_SECONDS,
    });
  } else {
    throw new AppApiError(
      "INTERNAL_ERROR",
      "Provedor de armazenamento sem suporte a envio direto.",
    );
  }

  return {
    mediaId,
    uploadMethod,
    uploadUrl,
    ...(uploadFields ? { uploadFields } : {}),
    storageKey,
    expiresInSeconds: PRESIGN_EXPIRES_IN_SECONDS,
  };
}

async function markFailedAndCleanup(
  db: CmsDatabase,
  storage: MediaStorageClient,
  mediaId: string,
  storageKey: string,
  kind: MediaKind,
  actorId: string,
  requestId: string,
  reason: string,
  formats?: { expectedKind: string; expectedMime: string; detectedKind: string; detectedMime: string },
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .update(mediaAssets)
      .set({ status: "failed" })
      .where(eq(mediaAssets.id, mediaId));

    await tx.insert(auditLogs).values({
      actorId,
      action: "media.confirm_rejected",
      entityType: "media",
      entityId: mediaId,
      requestId,
      metadata: { reason, ...formats },
    });
  });

  try {
    await storage.deleteObject(storageKey, kind);
  } catch {
    // Cleanup melhor-esforço.
  }
}

export async function confirmMediaUpload(
  db: CmsDatabase,
  storage: MediaStorageClient,
  input: {
    mediaId: string;
    actorId: string;
    requestId: string;
  },
): Promise<MediaAsset> {
  const [record] = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, input.mediaId), isNull(mediaAssets.deletedAt)))
    .limit(1);

  if (!record) {
    throw new AppApiError("NOT_FOUND", "Arquivo de mídia não encontrado.");
  }

  if (record.status === "failed") {
    throw new AppApiError(
      "VALIDATION_ERROR",
      "Este envio falhou anteriormente. Envie o arquivo novamente.",
    );
  }

  if (record.status === "ready") {
    return toMediaAssetView(record);
  }

  const kind = record.kind as MediaKind;
  const maxBytes = maxBytesForKind(kind);
  let authoritativeSizeBytes = 0;
  let dimensions: { width: number | null; height: number | null };

  if (storage.inspectStoredObject) {
    const stored = await storage.inspectStoredObject(record.storageKey, kind);
    if (!stored) {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "O envio do arquivo ainda não foi concluído no armazenamento.",
      );
    }

    const allowedFormats = VALID_STORED_FORMATS_BY_MIME[record.mimeType] ?? [];
    if (
      stored.resourceType !== kind ||
      !allowedFormats.includes(stored.format)
    ) {
      await markFailedAndCleanup(
        db,
        storage,
        record.id,
        record.storageKey,
        kind,
        input.actorId,
        input.requestId,
        "stored_format_mismatch",
      );
      throw new AppApiError(
        "VALIDATION_ERROR",
        "O formato real armazenado não corresponde ao tipo permitido.",
      );
    }

    if (stored.contentLength <= 0 || stored.contentLength > maxBytes) {
      await markFailedAndCleanup(
        db,
        storage,
        record.id,
        record.storageKey,
        kind,
        input.actorId,
        input.requestId,
        "size_limit_exceeded",
      );
      throw new AppApiError(
        "PAYLOAD_TOO_LARGE",
        kind === "image"
          ? "A imagem enviada ultrapassa o limite máximo de 10 MB."
          : "O vídeo enviado ultrapassa o limite máximo de 25 MB.",
      );
    }

    authoritativeSizeBytes = stored.contentLength;
    // The Admin API describes the original. CDN delivery can transcode images.
    dimensions = stored;
  } else {
    const head = await storage.headObject(record.storageKey, kind);
    if (!head) {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "O envio do arquivo ainda não foi concluído no armazenamento.",
      );
    }

    if (head.contentLength <= 0 || head.contentLength > maxBytes) {
      await markFailedAndCleanup(
        db,
        storage,
        record.id,
        record.storageKey,
        kind,
        input.actorId,
        input.requestId,
        "size_limit_exceeded",
      );
      throw new AppApiError(
        "PAYLOAD_TOO_LARGE",
        kind === "image"
          ? "A imagem enviada ultrapassa o limite máximo de 10 MB."
          : "O vídeo enviado ultrapassa o limite máximo de 25 MB.",
      );
    }

    authoritativeSizeBytes = head.contentLength;
    const headBytes = await storage.readHeadBytes(
      record.storageKey,
      MAGIC_BYTES_READ_LIMIT,
      kind,
    );
    const inspected = inspectMediaBuffer(headBytes);

    if (
      !inspected ||
      inspected.kind !== record.kind ||
      inspected.mimeType !== record.mimeType
    ) {
      await markFailedAndCleanup(
        db,
        storage,
        record.id,
        record.storageKey,
        kind,
        input.actorId,
        input.requestId,
        inspected ? "mime_mismatch" : "invalid_magic_bytes",
        inspected ? {
          expectedKind: record.kind,
          expectedMime: record.mimeType,
          detectedKind: inspected.kind,
          detectedMime: inspected.mimeType,
        } : undefined,
      );
      throw new AppApiError(
        "VALIDATION_ERROR",
        inspected
          ? `O arquivo foi cadastrado como ${record.kind} (${record.mimeType}), mas o armazenamento retornou ${inspected.kind} (${inspected.mimeType}).`
          : "O conteúdo real do arquivo não corresponde a uma imagem ou vídeo MP4 válido.",
      );
    }
    dimensions = inspected;
  }

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(mediaAssets)
      .set({
        status: "ready",
        sizeBytes: authoritativeSizeBytes,
        width: dimensions.width,
        height: dimensions.height,
      })
      .where(eq(mediaAssets.id, record.id))
      .returning();

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.confirm",
      entityType: "media",
      entityId: record.id,
      requestId: input.requestId,
      metadata: {
        mimeType: record.mimeType,
        sizeBytes: authoritativeSizeBytes,
        width: dimensions.width,
        height: dimensions.height,
      },
    });

    return row;
  });

  if (!updated) {
    throw new AppApiError(
      "INTERNAL_ERROR",
      "Não foi possível finalizar o registro da mídia.",
    );
  }

  return toMediaAssetView(updated);
}

export async function listMedia(
  db: CmsDatabase,
  query: {
    folder?: MediaFolder;
    kind?: MediaKind;
    limit: number;
    cursor?: string;
  },
): Promise<MediaListResult> {
  const conditions = [
    eq(mediaAssets.status, "ready"),
    isNull(mediaAssets.deletedAt),
  ];

  if (query.folder) {
    conditions.push(eq(mediaAssets.folder, query.folder));
  }
  if (query.kind) {
    conditions.push(eq(mediaAssets.kind, query.kind));
  }
  if (query.cursor) {
    conditions.push(lt(mediaAssets.createdAt, new Date(query.cursor)));
  }

  const rows = await db
    .select()
    .from(mediaAssets)
    .where(and(...conditions))
    .orderBy(desc(mediaAssets.createdAt))
    .limit(query.limit + 1);

  const hasMore = rows.length > query.limit;
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  return {
    items: pageRows.map(toMediaAssetView),
    nextCursor: hasMore && lastRow ? lastRow.createdAt.toISOString() : null,
  };
}

export async function updateMedia(
  db: CmsDatabase,
  input: {
    mediaId: string;
    data: MediaUpdateInput;
    actorId: string;
    requestId: string;
  },
): Promise<MediaAsset> {
  if (input.data.altDefault === undefined && input.data.folder === undefined) {
    throw new AppApiError(
      "VALIDATION_ERROR",
      "Informe ao menos um campo para atualizar.",
    );
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(mediaAssets)
      .set({
        ...(input.data.altDefault !== undefined
          ? { altDefault: input.data.altDefault }
          : {}),
        ...(input.data.folder !== undefined
          ? { folder: input.data.folder }
          : {}),
      })
      .where(
        and(eq(mediaAssets.id, input.mediaId), isNull(mediaAssets.deletedAt)),
      )
      .returning();

    if (!updated) {
      throw new AppApiError("NOT_FOUND", "Arquivo de mídia não encontrado.");
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.update",
      entityType: "media",
      entityId: updated.id,
      requestId: input.requestId,
      metadata: {
        updatedAlt: input.data.altDefault !== undefined,
        updatedFolder: input.data.folder !== undefined,
      },
    });

    return toMediaAssetView(updated);
  });
}

export async function findMediaReferences(
  db: Pick<CmsDatabase, "select">,
  media: { id: string; publicUrl: string; storageKey: string },
): Promise<ApiErrorDetail[]> {
  const urlPattern = `%${escapeLikePattern(media.publicUrl)}%`;
  const keyPattern = `%${escapeLikePattern(media.storageKey)}%`;

  const [adRefs, eventRefs, blockRefs, revisionRefs] = await Promise.all([
    db
      .select({ id: adSlots.id, label: adSlots.label })
      .from(adSlots)
      .where(
        or(
          eq(adSlots.draftMediaId, media.id),
          eq(adSlots.publishedMediaId, media.id),
        ),
      ),
    db
      .select({ id: events.id, title: events.title })
      .from(events)
      .where(and(eq(events.coverMediaId, media.id), isNull(events.deletedAt))),
    db
      .select({
        pageKey: contentBlocks.pageKey,
        blockKey: contentBlocks.blockKey,
      })
      .from(contentBlocks)
      .where(
        or(
          sql`${contentBlocks.draftData}::text LIKE ${urlPattern} ESCAPE '\\'`,
          sql`${contentBlocks.publishedData}::text LIKE ${urlPattern} ESCAPE '\\'`,
          sql`${contentBlocks.draftData}::text LIKE ${keyPattern} ESCAPE '\\'`,
          sql`${contentBlocks.publishedData}::text LIKE ${keyPattern} ESCAPE '\\'`,
        ),
      ),
    db
      .select({ id: contentRevisions.id })
      .from(contentRevisions)
      .where(
        or(
          sql`${contentRevisions.snapshotData}::text LIKE ${urlPattern} ESCAPE '\\'`,
          sql`${contentRevisions.snapshotData}::text LIKE ${keyPattern} ESCAPE '\\'`,
        ),
      ),
  ]);

  const details: ApiErrorDetail[] = [];

  for (const ad of adRefs) {
    details.push({
      path: `ad_slots.${ad.id}`,
      message: `Anúncio: ${ad.label}`,
    });
  }
  for (const ev of eventRefs) {
    details.push({
      path: `events.${ev.id}`,
      message: `Evento: ${ev.title}`,
    });
  }
  for (const block of blockRefs) {
    details.push({
      path: `content_blocks.${block.pageKey}.${block.blockKey}`,
      message: `Página ${block.pageKey} (${block.blockKey})`,
    });
  }
  for (const rev of revisionRefs) {
    details.push({
      path: `content_revisions.${rev.id}`,
      message: "Histórico de revisão publicada",
    });
  }

  return details;
}

export async function deleteMedia(
  db: CmsDatabase,
  input: {
    mediaId: string;
    actorId: string;
    requestId: string;
  },
  storage?: MediaStorageClient,
): Promise<void> {
  const deletedRecord = await db.transaction(async (tx) => {
    if (typeof (tx as { execute?: unknown }).execute === "function") {
      await tx.execute(
        sql`SELECT id FROM media_assets WHERE id = ${input.mediaId} FOR UPDATE`,
      );
    }

    const [record] = await tx
      .select({
        id: mediaAssets.id,
        publicUrl: mediaAssets.publicUrl,
        storageKey: mediaAssets.storageKey,
        kind: mediaAssets.kind,
      })
      .from(mediaAssets)
      .where(
        and(eq(mediaAssets.id, input.mediaId), isNull(mediaAssets.deletedAt)),
      )
      .limit(1);

    if (!record) {
      throw new AppApiError("NOT_FOUND", "Arquivo de mídia não encontrado.");
    }

    const references = await findMediaReferences(tx, record);
    if (references.length > 0) {
      throw new AppApiError(
        "CONFLICT",
        "Esta mídia está em uso no site e não pode ser excluída.",
        references,
      );
    }

    const now = new Date();
    await tx
      .update(mediaAssets)
      .set({ deletedAt: now })
      .where(eq(mediaAssets.id, record.id));

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "media.delete",
      entityType: "media",
      entityId: record.id,
      requestId: input.requestId,
      metadata: {},
    });

    return record;
  });

  if (storage) {
    try {
      await storage.deleteObject(
        deletedRecord.storageKey,
        (deletedRecord.kind as MediaKind | undefined) ?? "image",
      );
    } catch {
      // Melhor esforço: o soft-delete já foi confirmado no Postgres.
    }
  }
}

export async function cleanupAbandonedMedia(
  db: CmsDatabase,
  storage: MediaStorageClient,
  now: Date = new Date(),
  maxAgeMs = 24 * 60 * 60 * 1000,
): Promise<number> {
  const cutoff = new Date(now.getTime() - maxAgeMs);
  const staleRows = await db
    .select({
      id: mediaAssets.id,
      storageKey: mediaAssets.storageKey,
      kind: mediaAssets.kind,
    })
    .from(mediaAssets)
    .where(
      and(
        or(eq(mediaAssets.status, "pending"), eq(mediaAssets.status, "failed")),
        isNull(mediaAssets.deletedAt),
        lt(mediaAssets.createdAt, cutoff),
      ),
    );

  let cleaned = 0;
  for (const row of staleRows) {
    try {
      await storage.deleteObject(row.storageKey, row.kind as MediaKind);
    } catch {
      // Melhor esforço ao limpar objeto órfão.
    }
    await db
      .update(mediaAssets)
      .set({ deletedAt: now })
      .where(eq(mediaAssets.id, row.id));
    cleaned += 1;
  }

  return cleaned;
}
