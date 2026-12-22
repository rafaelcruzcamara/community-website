import path from "node:path";
import { PublicBootstrapSchema } from "@missao-servos/contracts";
import { describe, expect, it } from "vitest";
import { buildSeedBootstrap } from "@/db/seed-data";
import {
  SITE_ASSET_MANIFEST,
  inspectSiteAsset,
  rewriteBlockMediaUrls,
  type MediaUrlReplacement,
} from "./asset-manifest";

const REPO_ROOT = path.resolve(process.cwd(), "..");

function collectMediaUrlsFromJson(value: unknown, out: Set<string>): void {
  if (typeof value === "string") {
    if (value.startsWith("https://media.servosdoespiritosanto.com/")) {
      out.add(value.replace("https://media.servosdoespiritosanto.com/", ""));
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectMediaUrlsFromJson(item, out);
    return;
  }
  if (value && typeof value === "object") {
    for (const entry of Object.values(value as Record<string, unknown>)) {
      collectMediaUrlsFromJson(entry, out);
    }
  }
}

describe("site asset manifest (T-23)", () => {
  it("covers every media key referenced in buildSeedBootstrap()", () => {
    const seed = buildSeedBootstrap();
    const usedKeys = new Set<string>();
    collectMediaUrlsFromJson(seed, usedKeys);

    const manifestKeys = new Set(SITE_ASSET_MANIFEST.map((item) => item.seedKey));
    const missing = Array.from(usedKeys).filter((key) => !manifestKeys.has(key));
    expect(missing).toEqual([]);
  });

  it("inspects all local source files with valid magic bytes and real dimensions", () => {
    const uniqueStorageKeys = new Set<string>();
    for (const entry of SITE_ASSET_MANIFEST) {
      const inspected = inspectSiteAsset(REPO_ROOT, entry);
      expect(inspected.sizeBytes).toBeGreaterThan(0);
      expect(uniqueStorageKeys.has(inspected.storageKey)).toBe(false);
      uniqueStorageKeys.add(inspected.storageKey);

      if (inspected.kind === "image") {
        expect(inspected.width, entry.seedKey).toBeGreaterThan(0);
        expect(inspected.height, entry.seedKey).toBeGreaterThan(0);
      }
    }
  }, 30_000);

  it("rewrites block media URLs and dimensions while preserving PublicBootstrapSchema validity", () => {
    const seed = structuredClone(buildSeedBootstrap());
    const replacements = new Map<string, MediaUrlReplacement>();
    for (const entry of SITE_ASSET_MANIFEST) {
      const inspected = inspectSiteAsset(REPO_ROOT, entry);
      replacements.set(entry.seedKey, {
        url: `/local-media/${inspected.storageKey}`,
        width: inspected.width,
        height: inspected.height,
      });
    }

    const rewrittenBlocks = rewriteBlockMediaUrls(
      seed.blocks,
      replacements,
    ) as typeof seed.blocks;

    const validated = PublicBootstrapSchema.parse({
      ...seed,
      blocks: rewrittenBlocks,
    });
    expect(validated.blocks.home.carousel.slides[0]?.image.src).toMatch(
      /^\/local-media\/home\/banner-principal\./,
    );
    expect(validated.blocks.hallel.galeria.items[1]?.type).toBe("video");
  }, 30_000);

  it("rewrites sibling poster.src inside video objects when src also matches a replacement", () => {
    const replacements = new Map<string, MediaUrlReplacement>([
      [
        "hallel/hallel-lual.mp4",
        {
          url: "https://res.cloudinary.com/demo/video/upload/missao-servos/hallel/hallel-lual.mp4",
          width: 0,
          height: 0,
        },
      ],
      [
        "hallel/fogueirahallel.webp",
        {
          url: "https://res.cloudinary.com/demo/image/upload/missao-servos/hallel/fogueirahallel.webp",
          width: 1280,
          height: 720,
        },
      ],
    ]);

    const input = {
      type: "video",
      src: "https://media.servosdoespiritosanto.com/hallel/hallel-lual.mp4",
      poster: {
        src: "https://media.servosdoespiritosanto.com/hallel/fogueirahallel.webp",
        width: 640,
        height: 360,
      },
    };

    const output = rewriteBlockMediaUrls(input, replacements) as typeof input;
    expect(output.src).toBe(
      "https://res.cloudinary.com/demo/video/upload/missao-servos/hallel/hallel-lual.mp4",
    );
    expect(output.poster.src).toBe(
      "https://res.cloudinary.com/demo/image/upload/missao-servos/hallel/fogueirahallel.webp",
    );
    expect(output.poster.width).toBe(1280);
    expect(output.poster.height).toBe(720);
  });
});
