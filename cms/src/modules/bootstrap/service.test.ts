import { PublicBootstrapSchema } from "@missao-servos/contracts";
import { describe, expect, it } from "vitest";
import type { CmsDatabase } from "@/db";
import { adSlots, contentBlocks, events, mediaAssets } from "@/db/schema";
import {
  buildSeedAdSlots,
  buildSeedContentBlocks,
  buildSeedMediaAssets,
} from "@/db/seed-data";
import { AppApiError } from "@/lib/api-error";
import { getPublicBootstrap } from "./service";

type BlockRow = {
  pageKey: string;
  blockKey: string;
  draftData: Record<string, unknown>;
  publishedData: Record<string, unknown>;
};

type AdRow = typeof adSlots.$inferSelect;
type MediaRow = Pick<
  typeof mediaAssets.$inferSelect,
  "id" | "publicUrl" | "width" | "height"
>;

function createFakeDb(state: {
  blocks: BlockRow[];
  ads: AdRow[];
  media: MediaRow[];
}): CmsDatabase {
  const db = {
    select: (fields?: Record<string, unknown>) => ({
      from: (table: unknown) => {
        if (table === contentBlocks) {
          return Promise.resolve(
            state.blocks.map((row) => {
              if (fields && !("draftData" in fields)) {
                return {
                  pageKey: row.pageKey,
                  blockKey: row.blockKey,
                  publishedData: row.publishedData,
                };
              }
              return row;
            }),
          );
        }
        if (table === adSlots) {
          return {
            orderBy: () =>
              Promise.resolve(
                [...state.ads].sort((a, b) => a.id.localeCompare(b.id)),
              ),
          };
        }
        if (table === mediaAssets) {
          return {
            where: () => Promise.resolve(state.media),
          };
        }
        if (table === events) {
          return {
            where: () => ({
              orderBy: () => Promise.resolve([]),
            }),
          };
        }
        return Promise.resolve([]);
      },
    }),
  };

  return db as unknown as CmsDatabase;
}

function buildSeedState() {
  const now = new Date("2026-12-21T16:00:00.000Z");
  const blocks: BlockRow[] = buildSeedContentBlocks().map((block) => ({
    pageKey: block.pageKey,
    blockKey: block.blockKey,
    draftData: structuredClone(block.data),
    publishedData: structuredClone(block.data),
  }));

  const media: MediaRow[] = buildSeedMediaAssets().map((item) => ({
    id: item.id,
    publicUrl: item.publicUrl,
    width: item.width,
    height: item.height,
  }));

  const ads: AdRow[] = buildSeedAdSlots().map((ad) => ({
    id: ad.id,
    pageKey: ad.pageKey,
    label: ad.label,
    format: ad.format,
    draftIsVisible: ad.isVisible,
    draftMediaId: ad.mediaId,
    draftAlt: ad.alt,
    draftAriaLabel: ad.ariaLabel,
    draftHref: ad.href,
    draftExternal: ad.external,
    draftObjectPosition: ad.objectPosition,
    draftStartsAt: null,
    draftEndsAt: null,
    publishedIsVisible: ad.isVisible,
    publishedMediaId: ad.mediaId,
    publishedAlt: ad.alt,
    publishedAriaLabel: ad.ariaLabel,
    publishedHref: ad.href,
    publishedExternal: ad.external,
    publishedObjectPosition: ad.objectPosition,
    publishedStartsAt: null,
    publishedEndsAt: null,
    hasUnpublishedChanges: false,
    updatedBy: null,
    updatedAt: now,
  }));

  return { blocks, ads, media, now };
}

describe("public bootstrap service", () => {
  it("returns complete published bootstrap valid against PublicBootstrapSchema", async () => {
    const state = buildSeedState();
    const payload = await getPublicBootstrap(createFakeDb(state), state.now);

    const parsed = PublicBootstrapSchema.parse(payload);
    expect(Object.keys(parsed.blocks)).toHaveLength(10);
    expect(parsed.ads).toHaveLength(4);
    expect(parsed.events).toEqual([]);
  });

  it("never leaks draft content blocks or draft ad fields", async () => {
    const state = buildSeedState();
    const citacao = state.blocks.find(
      (block) => block.pageKey === "home" && block.blockKey === "citacao",
    );
    if (!citacao) throw new Error("Bloco home.citacao ausente no seed.");
    const publishedCite = citacao.publishedData.cite;
    citacao.draftData = {
      ...citacao.draftData,
      cite: "RASCUNHO-SECRETO-NAO-VAZAR",
    };

    const firstAd = state.ads[0];
    if (!firstAd) throw new Error("Nenhum ad no seed.");
    const publishedAlt = firstAd.publishedAlt;
    firstAd.draftIsVisible = !firstAd.publishedIsVisible;
    firstAd.draftAlt = "ALT-RASCUNHO-SECRETO";

    const payload = await getPublicBootstrap(createFakeDb(state), state.now);
    expect(payload.blocks.home.citacao.cite).toBe(publishedCite);
    expect(payload.blocks.home.citacao.cite).not.toContain("RASCUNHO-SECRETO");

    const returnedAd = payload.ads.find((ad) => ad.id === firstAd.id);
    expect(returnedAd?.visible).toBe(firstAd.publishedIsVisible);
    expect(returnedAd?.alt).toBe(publishedAlt);
  });

  it("respects publishedStartsAt and publishedEndsAt window for ads", async () => {
    const state = buildSeedState();
    const firstAd = state.ads[0];
    if (!firstAd) throw new Error("Nenhum ad no seed.");
    firstAd.publishedIsVisible = true;
    firstAd.publishedStartsAt = new Date("2026-12-22T12:00:00.000Z");
    firstAd.publishedEndsAt = new Date("2026-12-25T12:00:00.000Z");

    const beforeStart = await getPublicBootstrap(
      createFakeDb(state),
      new Date("2026-12-21T12:00:00.000Z"),
    );
    expect(beforeStart.ads.find((ad) => ad.id === firstAd.id)?.visible).toBe(
      false,
    );

    const insideWindow = await getPublicBootstrap(
      createFakeDb(state),
      new Date("2026-12-23T12:00:00.000Z"),
    );
    expect(insideWindow.ads.find((ad) => ad.id === firstAd.id)?.visible).toBe(
      true,
    );

    const afterEnd = await getPublicBootstrap(
      createFakeDb(state),
      new Date("2026-12-26T12:00:00.000Z"),
    );
    expect(afterEnd.ads.find((ad) => ad.id === firstAd.id)?.visible).toBe(
      false,
    );
  });

  it("fails closed when a required block is missing", async () => {
    const state = buildSeedState();
    state.blocks = state.blocks.filter(
      (block) => !(block.pageKey === "home" && block.blockKey === "citacao"),
    );

    await expect(
      getPublicBootstrap(createFakeDb(state), state.now),
    ).rejects.toBeInstanceOf(AppApiError);
  });
});
