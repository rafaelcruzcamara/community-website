import {
  BOOTSTRAP_SCHEMA_VERSION,
  CONTENT_BLOCK_SCHEMAS,
  PAGE_KEYS,
  PublicBootstrapSchema,
  type PageKey,
  type PublicAdSlot,
  type PublicBootstrap,
} from "@missao-servos/contracts";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import { adSlots, contentBlocks, mediaAssets } from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { toPublicAdSlot } from "@/modules/ads/visibility";
import { listPublicEvents } from "@/modules/events/service";

function createEmptyBlocksMap(): Record<PageKey, Record<string, unknown>> {
  const map = Object.create(null) as Record<PageKey, Record<string, unknown>>;
  for (const pageKey of PAGE_KEYS) {
    map[pageKey] = Object.create(null) as Record<string, unknown>;
  }
  return map;
}

export async function getPublicBootstrap(
  db: CmsDatabase,
  now: Date = new Date(),
): Promise<PublicBootstrap> {
  // Seleciona SOMENTE dados publicados (publishedData / published*),
  // garantindo que rascunhos nunca vazem para o build público.
  const [blockRows, adRows, publicEvents] = await Promise.all([
    db
      .select({
        pageKey: contentBlocks.pageKey,
        blockKey: contentBlocks.blockKey,
        publishedData: contentBlocks.publishedData,
      })
      .from(contentBlocks),
    db.select().from(adSlots).orderBy(asc(adSlots.id)),
    listPublicEvents(db, now),
  ]);

  const blocks = createEmptyBlocksMap();
  for (const row of blockRows) {
    if (!Object.hasOwn(CONTENT_BLOCK_SCHEMAS, row.pageKey)) continue;
    const pageKey = row.pageKey as PageKey;
    const pageSchemas = CONTENT_BLOCK_SCHEMAS[pageKey];
    if (!Object.hasOwn(pageSchemas, row.blockKey)) continue;
    blocks[pageKey][row.blockKey] = row.publishedData;
  }

  const ads: PublicAdSlot[] = [];
  if (adRows.length > 0) {
    const mediaIds = Array.from(
      new Set(adRows.map((row) => row.publishedMediaId)),
    );
    const mediaRows = await db
      .select({
        id: mediaAssets.id,
        publicUrl: mediaAssets.publicUrl,
        width: mediaAssets.width,
        height: mediaAssets.height,
      })
      .from(mediaAssets)
      .where(
        and(
          inArray(mediaAssets.id, mediaIds),
          eq(mediaAssets.status, "ready"),
          isNull(mediaAssets.deletedAt),
        ),
      );

    const mediaById = new Map(mediaRows.map((m) => [m.id, m]));
    for (const row of adRows) {
      const media = mediaById.get(row.publishedMediaId);
      if (!media) continue;
      ads.push(toPublicAdSlot(row, media, now));
    }
  }

  const rawPayload = {
    schemaVersion: BOOTSTRAP_SCHEMA_VERSION,
    generatedAt: now.toISOString(),
    blocks: Object.fromEntries(
      PAGE_KEYS.map((pageKey) => [pageKey, { ...blocks[pageKey] }]),
    ),
    ads,
    events: publicEvents,
  };

  const parsed = PublicBootstrapSchema.safeParse(rawPayload);
  if (!parsed.success) {
    console.error(
      JSON.stringify({
        event: "bootstrap.validation_failed",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          code: issue.code,
        })),
      }),
    );
    throw new AppApiError(
      "INTERNAL_ERROR",
      "Os dados publicados do site estão incompletos ou inválidos.",
    );
  }

  return parsed.data;
}
