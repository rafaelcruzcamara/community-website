import {
  UuidSchema,
  type CreateEventInput,
  type EventContract,
  type EventStatus,
  type UpdateEventInput,
} from "@missao-servos/contracts";
import {
  and,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { z } from "zod";
import type { CmsDatabase } from "@/db";
import { auditLogs, events, mediaAssets } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import {
  isEventDisplayActive,
  parseEventDateInput,
  toPublicEventContract,
} from "./dates";

export interface AdminEventMediaSummary {
  id: string;
  publicUrl: string;
  width: number | null;
  height: number | null;
  altDefault: string;
}

export interface AdminEventView {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  schedule: string;
  importantInfo: string;
  categoryLabel: string | null;
  coverMediaId: string | null;
  coverMedia: AdminEventMediaSummary | null;
  coverObjectPosition: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  mapsUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  displayStartsAt: string | null;
  displayEndsAt: string | null;
  registrationUrl: string | null;
  registrationStartsAt: string | null;
  registrationEndsAt: string | null;
  status: EventStatus;
  isFeatured: boolean;
  isFixed: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export const ListAdminEventsQuerySchema = z
  .object({
    status: z.enum(["all", "draft", "published", "archived"]).default("all"),
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

export type ListAdminEventsQuery = z.infer<typeof ListAdminEventsQuerySchema>;

function escapeLikePattern(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

interface EventCursor {
  updatedAt: string;
  id: string;
}

function encodeCursor(cursor: EventCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

function decodeCursor(raw: string): EventCursor | null {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    ) as unknown;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof (parsed as EventCursor).updatedAt === "string" &&
      typeof (parsed as EventCursor).id === "string"
    ) {
      const date = new Date((parsed as EventCursor).updatedAt);
      if (Number.isNaN(date.getTime())) return null;
      if (!UuidSchema.safeParse((parsed as EventCursor).id).success) {
        return null;
      }
      return {
        updatedAt: (parsed as EventCursor).updatedAt,
        id: (parsed as EventCursor).id,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  const causeCode = (error as { cause?: { code?: unknown } }).cause?.code;
  return code === "23505" || causeCode === "23505";
}

function assertValidDatePair(
  start: Date | null,
  end: Date | null,
  path: string,
  message: string,
): void {
  if (start && end && end.getTime() < start.getTime()) {
    throw new AppApiError("VALIDATION_ERROR", message, [{ path, message }]);
  }
}

function toAdminEventView(
  row: typeof events.$inferSelect,
  coverMedia: AdminEventMediaSummary | null,
): AdminEventView {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    schedule: row.schedule,
    importantInfo: row.importantInfo,
    categoryLabel: row.categoryLabel,
    coverMediaId: row.coverMediaId,
    coverMedia,
    coverObjectPosition: row.coverObjectPosition,
    venueName: row.venueName,
    address: row.address,
    city: row.city,
    state: row.state,
    mapsUrl: row.mapsUrl,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    displayStartsAt: row.displayStartsAt
      ? row.displayStartsAt.toISOString()
      : null,
    displayEndsAt: row.displayEndsAt ? row.displayEndsAt.toISOString() : null,
    registrationUrl: row.registrationUrl,
    registrationStartsAt: row.registrationStartsAt
      ? row.registrationStartsAt.toISOString()
      : null,
    registrationEndsAt: row.registrationEndsAt
      ? row.registrationEndsAt.toISOString()
      : null,
    status: row.status as EventStatus,
    isFeatured: row.isFeatured,
    isFixed: row.isFixed,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function loadMediaSummariesById(
  db: Pick<CmsDatabase, "select">,
  ids: (string | null)[],
): Promise<Map<string, AdminEventMediaSummary>> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id): id is string => typeof id === "string")),
  );
  if (uniqueIds.length === 0) return new Map();

  const rows = await db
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
        inArray(mediaAssets.id, uniqueIds),
        eq(mediaAssets.status, "ready"),
        isNull(mediaAssets.deletedAt),
      ),
    );

  return new Map(rows.map((m) => [m.id, m]));
}

async function assertReadyMedia(
  db: Pick<CmsDatabase, "select">,
  mediaId: string,
): Promise<AdminEventMediaSummary> {
  const [mediaRow] = await db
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
        eq(mediaAssets.id, mediaId),
        eq(mediaAssets.status, "ready"),
        isNull(mediaAssets.deletedAt),
      ),
    )
    .limit(1);

  if (!mediaRow) {
    throw new AppApiError(
      "VALIDATION_ERROR",
      "A imagem de capa selecionada não está disponível na biblioteca.",
    );
  }
  return mediaRow;
}

export async function listAdminEvents(
  db: CmsDatabase,
  rawQuery: Partial<ListAdminEventsQuery> = {},
): Promise<{ items: AdminEventView[]; nextCursor: string | null }> {
  const query = ListAdminEventsQuerySchema.parse(rawQuery);
  const conditions = [isNull(events.deletedAt)];

  if (query.status !== "all") {
    conditions.push(eq(events.status, query.status));
  }

  if (query.q && query.q.length > 0) {
    const pattern = `%${escapeLikePattern(query.q)}%`;
    const searchClause = or(
      ilike(events.title, pattern),
      ilike(events.slug, pattern),
    );
    if (searchClause) conditions.push(searchClause);
  }

  if (query.cursor) {
    const cursor = decodeCursor(query.cursor);
    if (!cursor) {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Cursor de paginação inválido.",
      );
    }
    const cursorDate = new Date(cursor.updatedAt);
    const cursorClause = or(
      lt(events.updatedAt, cursorDate),
      and(eq(events.updatedAt, cursorDate), lt(events.id, cursor.id)),
    );
    if (cursorClause) conditions.push(cursorClause);
  }

  const rows = await db
    .select()
    .from(events)
    .where(and(...conditions))
    .orderBy(desc(events.updatedAt), desc(events.id))
    .limit(query.limit + 1);

  const hasMore = rows.length > query.limit;
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
  const mediaById = await loadMediaSummariesById(
    db,
    pageRows.map((row) => row.coverMediaId),
  );

  const items = pageRows.map((row) =>
    toAdminEventView(
      row,
      row.coverMediaId ? (mediaById.get(row.coverMediaId) ?? null) : null,
    ),
  );

  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? encodeCursor({
          updatedAt: lastRow.updatedAt.toISOString(),
          id: lastRow.id,
        })
      : null;

  return { items, nextCursor };
}

export async function getAdminEventById(
  db: CmsDatabase,
  id: string,
): Promise<AdminEventView> {
  const [row] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), isNull(events.deletedAt)))
    .limit(1);

  if (!row) {
    throw new AppApiError("NOT_FOUND", "Evento não encontrado.");
  }

  const mediaById = await loadMediaSummariesById(db, [row.coverMediaId]);
  return toAdminEventView(
    row,
    row.coverMediaId ? (mediaById.get(row.coverMediaId) ?? null) : null,
  );
}

export async function createAdminEvent(
  db: CmsDatabase,
  input: {
    data: CreateEventInput;
    actorId: string;
    requestId: string;
    idempotencyKey?: string;
  },
): Promise<{ event: AdminEventView; replayed: boolean }> {
  const normalizedKey = input.idempotencyKey?.trim();

  const startsAt = parseEventDateInput(input.data.startsAt);
  const endsAt = parseEventDateInput(input.data.endsAt);
  const displayStartsAt = parseEventDateInput(input.data.displayStartsAt);
  const displayEndsAt = parseEventDateInput(input.data.displayEndsAt);
  const registrationStartsAt = parseEventDateInput(
    input.data.registrationStartsAt,
  );
  const registrationEndsAt = parseEventDateInput(input.data.registrationEndsAt);

  assertValidDatePair(
    startsAt,
    endsAt,
    "endsAt",
    "A data de término do evento não pode ser anterior ao início.",
  );
  assertValidDatePair(
    displayStartsAt,
    displayEndsAt,
    "displayEndsAt",
    "O fim da exibição no site não pode ser anterior ao início.",
  );
  assertValidDatePair(
    registrationStartsAt,
    registrationEndsAt,
    "registrationEndsAt",
    "O encerramento das inscrições não pode ser anterior à abertura.",
  );

  try {
    return await db.transaction(async (tx) => {
      if (
        normalizedKey &&
        typeof (tx as { execute?: unknown }).execute === "function"
      ) {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(741002)`);
      }

      if (normalizedKey) {
        const [existingLog] = await tx
          .select({ entityId: auditLogs.entityId })
          .from(auditLogs)
          .where(
            and(
              eq(auditLogs.action, "event.create"),
              eq(auditLogs.actorId, input.actorId),
              sql`${auditLogs.metadata}->>'idempotencyKey' = ${normalizedKey}`,
            ),
          )
          .limit(1);

        if (existingLog?.entityId) {
          const [existingEvent] = await tx
            .select()
            .from(events)
            .where(
              and(eq(events.id, existingLog.entityId), isNull(events.deletedAt)),
            )
            .limit(1);

          if (existingEvent) {
            const mediaById = await loadMediaSummariesById(tx, [
              existingEvent.coverMediaId,
            ]);
            return {
              event: toAdminEventView(
                existingEvent,
                existingEvent.coverMediaId
                  ? (mediaById.get(existingEvent.coverMediaId) ?? null)
                  : null,
              ),
              replayed: true,
            };
          }
        }
      }

      let coverMedia: AdminEventMediaSummary | null = null;
      if (input.data.coverMediaId) {
        coverMedia = await assertReadyMedia(tx, input.data.coverMediaId);
      }

      const [slugConflict] = await tx
        .select({ id: events.id })
        .from(events)
        .where(and(eq(events.slug, input.data.slug), isNull(events.deletedAt)))
        .limit(1);

      if (slugConflict) {
        throw new AppApiError(
          "CONFLICT",
          "Já existe um evento ativo com este endereço (slug).",
        );
      }

      const [created] = await tx
        .insert(events)
        .values({
          slug: input.data.slug,
          title: input.data.title,
          summary: input.data.summary,
          description: input.data.description,
          schedule: input.data.schedule,
          importantInfo: input.data.importantInfo,
          categoryLabel: input.data.categoryLabel,
          coverMediaId: input.data.coverMediaId,
          coverObjectPosition: input.data.coverObjectPosition,
          venueName: input.data.venueName,
          address: input.data.address,
          city: input.data.city,
          state: input.data.state,
          mapsUrl: input.data.mapsUrl,
          startsAt,
          endsAt,
          displayStartsAt,
          displayEndsAt,
          registrationUrl: input.data.registrationUrl,
          registrationStartsAt,
          registrationEndsAt,
          status: input.data.status,
          isFeatured: input.data.isFeatured,
          isFixed: input.data.isFixed,
          sortOrder: input.data.sortOrder,
          updatedBy: input.actorId,
        })
        .returning();

      if (!created) {
        throw new AppApiError(
          "INTERNAL_ERROR",
          "Não foi possível criar o evento.",
        );
      }

      await tx.insert(auditLogs).values({
        actorId: input.actorId,
        action: "event.create",
        entityType: "event",
        entityId: created.id,
        requestId: input.requestId,
        metadata: {
          slug: created.slug,
          status: created.status,
          ...(normalizedKey ? { idempotencyKey: normalizedKey } : {}),
        },
      });

      return {
        event: toAdminEventView(created, coverMedia),
        replayed: false,
      };
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new AppApiError(
        "CONFLICT",
        "Já existe um evento ativo com este endereço (slug).",
      );
    }
    throw error;
  }
}

export async function updateAdminEvent(
  db: CmsDatabase,
  input: {
    id: string;
    data: UpdateEventInput;
    actorId: string;
    requestId: string;
  },
): Promise<AdminEventView> {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(events)
        .where(and(eq(events.id, input.id), isNull(events.deletedAt)))
        .limit(1);

      if (!existing) {
        throw new AppApiError("NOT_FOUND", "Evento não encontrado.");
      }

      if (input.data.slug !== undefined && input.data.slug !== existing.slug) {
        const [slugConflict] = await tx
          .select({ id: events.id })
          .from(events)
          .where(
            and(
              eq(events.slug, input.data.slug),
              isNull(events.deletedAt),
              ne(events.id, existing.id),
            ),
          )
          .limit(1);

        if (slugConflict) {
          throw new AppApiError(
            "CONFLICT",
            "Já existe um evento ativo com este endereço (slug).",
          );
        }
      }

      const effectiveCoverMediaId =
        input.data.coverMediaId !== undefined
          ? input.data.coverMediaId
          : existing.coverMediaId;

      let coverMedia: AdminEventMediaSummary | null = null;
      if (effectiveCoverMediaId) {
        if (input.data.coverMediaId !== undefined) {
          coverMedia = await assertReadyMedia(tx, effectiveCoverMediaId);
        } else {
          const mediaById = await loadMediaSummariesById(tx, [
            effectiveCoverMediaId,
          ]);
          coverMedia = mediaById.get(effectiveCoverMediaId) ?? null;
        }
      }

      const nextStartsAt =
        input.data.startsAt !== undefined
          ? parseEventDateInput(input.data.startsAt)
          : existing.startsAt;
      const nextEndsAt =
        input.data.endsAt !== undefined
          ? parseEventDateInput(input.data.endsAt)
          : existing.endsAt;
      const nextDisplayStartsAt =
        input.data.displayStartsAt !== undefined
          ? parseEventDateInput(input.data.displayStartsAt)
          : existing.displayStartsAt;
      const nextDisplayEndsAt =
        input.data.displayEndsAt !== undefined
          ? parseEventDateInput(input.data.displayEndsAt)
          : existing.displayEndsAt;
      const nextRegistrationStartsAt =
        input.data.registrationStartsAt !== undefined
          ? parseEventDateInput(input.data.registrationStartsAt)
          : existing.registrationStartsAt;
      const nextRegistrationEndsAt =
        input.data.registrationEndsAt !== undefined
          ? parseEventDateInput(input.data.registrationEndsAt)
          : existing.registrationEndsAt;

      // Valida datas mescladas (campo novo + campo já salvo no banco).
      assertValidDatePair(
        nextStartsAt,
        nextEndsAt,
        "endsAt",
        "A data de término do evento não pode ser anterior ao início.",
      );
      assertValidDatePair(
        nextDisplayStartsAt,
        nextDisplayEndsAt,
        "displayEndsAt",
        "O fim da exibição no site não pode ser anterior ao início.",
      );
      assertValidDatePair(
        nextRegistrationStartsAt,
        nextRegistrationEndsAt,
        "registrationEndsAt",
        "O encerramento das inscrições não pode ser anterior à abertura.",
      );

      const [updated] = await tx
        .update(events)
        .set({
          slug: input.data.slug ?? existing.slug,
          title: input.data.title ?? existing.title,
          summary: input.data.summary ?? existing.summary,
          description: input.data.description ?? existing.description,
          schedule: input.data.schedule ?? existing.schedule,
          importantInfo: input.data.importantInfo ?? existing.importantInfo,
          categoryLabel:
            input.data.categoryLabel !== undefined
              ? input.data.categoryLabel
              : existing.categoryLabel,
          coverMediaId: effectiveCoverMediaId,
          coverObjectPosition:
            input.data.coverObjectPosition ?? existing.coverObjectPosition,
          venueName: input.data.venueName ?? existing.venueName,
          address: input.data.address ?? existing.address,
          city: input.data.city ?? existing.city,
          state: input.data.state ?? existing.state,
          mapsUrl:
            input.data.mapsUrl !== undefined
              ? input.data.mapsUrl
              : existing.mapsUrl,
          startsAt: nextStartsAt,
          endsAt: nextEndsAt,
          displayStartsAt: nextDisplayStartsAt,
          displayEndsAt: nextDisplayEndsAt,
          registrationUrl:
            input.data.registrationUrl !== undefined
              ? input.data.registrationUrl
              : existing.registrationUrl,
          registrationStartsAt: nextRegistrationStartsAt,
          registrationEndsAt: nextRegistrationEndsAt,
          status: input.data.status ?? existing.status,
          isFeatured: input.data.isFeatured ?? existing.isFeatured,
          isFixed: input.data.isFixed ?? existing.isFixed,
          sortOrder: input.data.sortOrder ?? existing.sortOrder,
          updatedBy: input.actorId,
        })
        .where(eq(events.id, existing.id))
        .returning();

      if (!updated) {
        throw new AppApiError(
          "INTERNAL_ERROR",
          "Não foi possível salvar as alterações do evento.",
        );
      }

      const action =
        input.data.status === "published" && existing.status !== "published"
          ? "event.publish"
          : input.data.status === "archived" && existing.status !== "archived"
            ? "event.archive"
            : "event.update";

      await tx.insert(auditLogs).values({
        actorId: input.actorId,
        action,
        entityType: "event",
        entityId: updated.id,
        requestId: input.requestId,
        metadata: {
          slug: updated.slug,
          status: updated.status,
        },
      });

      return toAdminEventView(updated, coverMedia);
    });
  } catch (error) {
    if (isPgUniqueViolation(error)) {
      throw new AppApiError(
        "CONFLICT",
        "Já existe um evento ativo com este endereço (slug).",
      );
    }
    throw error;
  }
}

export async function softDeleteAdminEvent(
  db: CmsDatabase,
  input: {
    id: string;
    actorId: string;
    requestId: string;
  },
): Promise<void> {
  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .update(events)
      .set({
        deletedAt: new Date(),
        updatedBy: input.actorId,
      })
      .where(and(eq(events.id, input.id), isNull(events.deletedAt)))
      .returning({ id: events.id, slug: events.slug });

    if (!deleted) {
      throw new AppApiError("NOT_FOUND", "Evento não encontrado.");
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "event.delete",
      entityType: "event",
      entityId: deleted.id,
      requestId: input.requestId,
      metadata: {
        slug: deleted.slug,
      },
    });
  });
}

export async function listPublicEvents(
  db: CmsDatabase,
  now: Date = new Date(),
): Promise<EventContract[]> {
  const rows = await db
    .select()
    .from(events)
    .where(and(eq(events.status, "published"), isNull(events.deletedAt)))
    .orderBy(asc(events.startsAt), asc(events.sortOrder), asc(events.createdAt));

  const visibleRows = rows.filter((row) => isEventDisplayActive(row, now));
  if (visibleRows.length === 0) return [];

  visibleRows.sort((a, b) => {
    const aTime = a.startsAt ? a.startsAt.getTime() : Number.POSITIVE_INFINITY;
    const bTime = b.startsAt ? b.startsAt.getTime() : Number.POSITIVE_INFINITY;
    if (aTime !== bTime) return aTime - bTime;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  const mediaById = await loadMediaSummariesById(
    db,
    visibleRows.map((row) => row.coverMediaId),
  );

  return visibleRows.map((row) =>
    toPublicEventContract(
      row,
      row.coverMediaId ? mediaById.get(row.coverMediaId) : undefined,
    ),
  );
}
