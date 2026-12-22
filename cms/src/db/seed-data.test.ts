import {
  KNOWN_AD_SLOT_IDS,
  PAGE_KEYS,
  PublicBootstrapSchema,
  getContentBlockSchema,
  hasRawHtmlTag,
} from "@missao-servos/contracts";
import { describe, expect, it } from "vitest";
import {
  buildSeedAdSlots,
  buildSeedBootstrap,
  buildSeedContentBlocks,
  buildSeedMediaAssets,
} from "./seed-data";

describe("seed-data integrity", () => {
  it("produces a bootstrap payload passing PublicBootstrapSchema with all 10 page keys and 4 ad slots", () => {
    const bootstrap = buildSeedBootstrap();
    const parsed = PublicBootstrapSchema.parse(bootstrap);

    expect(Object.keys(parsed.blocks).sort()).toEqual([...PAGE_KEYS].sort());
    expect(parsed.ads.map((ad) => ad.id).sort()).toEqual(
      [...KNOWN_AD_SLOT_IDS].sort(),
    );
  });

  it("produces seed content blocks matching every registered block schema", () => {
    const blocks = buildSeedContentBlocks();
    expect(blocks.length).toBeGreaterThanOrEqual(30);

    for (const block of blocks) {
      const schema = getContentBlockSchema(block.pageKey, block.blockKey);
      expect(schema, `${block.pageKey}.${block.blockKey}`).toBeDefined();
      expect(schema?.safeParse(block.data).success).toBe(true);
    }
  });

  it("links every seed ad slot to an existing seed media asset and keeps cessao FAQ HTML-free", () => {
    const mediaIds = new Set(buildSeedMediaAssets().map((asset) => asset.id));
    for (const slot of buildSeedAdSlots()) {
      expect(mediaIds.has(slot.mediaId)).toBe(true);
    }

    const bootstrap = buildSeedBootstrap();
    for (const item of bootstrap.blocks.cessao.faq.items) {
      expect(hasRawHtmlTag(item.question)).toBe(false);
      for (const paragraph of item.paragraphs) {
        for (const segment of paragraph.segments) {
          expect(hasRawHtmlTag(segment.text)).toBe(false);
        }
      }
    }
  });
});
