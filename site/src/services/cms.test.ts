import type { PublicAdSlot } from "@missao-servos/contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSeedBootstrap } from "../../../cms/src/db/seed-data";
import { computeAlbumRowGridTracks } from "../lib/caminho-album";
import {
  CmsUnavailableError,
  fetchCmsBootstrap,
  getCmsBootstrapUrl,
  getCmsMode,
  mergeHomeAdSlots,
} from "./cms";

afterEach(() => {
  vi.unstubAllEnvs();
});

function makeAd(id: string, visible: boolean): PublicAdSlot {
  return {
    id,
    format: id.includes("portrait") ? "portrait" : "leaderboard",
    visible,
    media: {
      src: `https://media.servosdoespiritosanto.com/ads/${id}.webp`,
      width: 1200,
      height: 400,
    },
    alt: `Arte ${id}`,
    ariaLabel: `Abrir ${id}`,
    href: "/cessao.html",
    external: false,
    objectPosition: "50% 50%",
  };
}

describe("site cms bootstrap service", () => {
  it("merges remote ads with 0, 1, 2, or 4 hidden slots cleanly", () => {
    const allVisible = mergeHomeAdSlots([
      makeAd("ad-leaderboard-retiros", true),
      makeAd("ad-portrait-semana-jovem", true),
      makeAd("ad-frentes-hallel", true),
      makeAd("ad-closing-www", true),
    ]);
    expect(Object.values(allVisible).every((ad) => ad.visible)).toBe(true);

    const twoHidden = mergeHomeAdSlots([
      makeAd("ad-leaderboard-retiros", false),
      makeAd("ad-portrait-semana-jovem", false),
      makeAd("ad-frentes-hallel", true),
      makeAd("ad-closing-www", true),
    ]);
    expect(twoHidden["ad-leaderboard-retiros"].visible).toBe(false);
    expect(twoHidden["ad-portrait-semana-jovem"].visible).toBe(false);
    expect(twoHidden["ad-frentes-hallel"].visible).toBe(true);
    expect(twoHidden["ad-closing-www"].visible).toBe(true);

    const missingMeansHidden = mergeHomeAdSlots([]);
    expect(Object.values(missingMeansHidden).every((ad) => !ad.visible)).toBe(
      true,
    );
  });

  it("accepts a full valid PublicBootstrapSchema payload", async () => {
    const seedBootstrap = buildSeedBootstrap();
    const validFetch: typeof fetch = async () =>
      new Response(JSON.stringify(seedBootstrap), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });

    const parsed = await fetchCmsBootstrap(
      "http://127.0.0.1:9999/api/v1/public/bootstrap",
      validFetch,
    );
    expect(Object.keys(parsed.blocks)).toHaveLength(10);
    expect(parsed.ads).toHaveLength(4);
  });

  it("fails closed on HTTP 500, missing block, unsafe href, or raw HTML in FAQ", async () => {
    const failHttp: typeof fetch = async () =>
      new Response("boom", { status: 500 });
    await expect(
      fetchCmsBootstrap(
        "http://127.0.0.1:9999/api/v1/public/bootstrap",
        failHttp,
      ),
    ).rejects.toBeInstanceOf(CmsUnavailableError);

    const missingBlock = structuredClone(buildSeedBootstrap()) as Record<
      string,
      unknown
    >;
    delete (missingBlock.blocks as Record<string, unknown>).contato;
    const failMissingBlock: typeof fetch = async () =>
      new Response(JSON.stringify(missingBlock), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    await expect(
      fetchCmsBootstrap(
        "http://127.0.0.1:9999/api/v1/public/bootstrap",
        failMissingBlock,
      ),
    ).rejects.toMatchObject({ reason: "invalid-schema" });

    const unsafeHref = structuredClone(buildSeedBootstrap());
    if (unsafeHref.ads[0]) {
      unsafeHref.ads[0].href = "javascript:alert(1)";
    }
    const failUnsafeHref: typeof fetch = async () =>
      new Response(JSON.stringify(unsafeHref), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    await expect(
      fetchCmsBootstrap(
        "http://127.0.0.1:9999/api/v1/public/bootstrap",
        failUnsafeHref,
      ),
    ).rejects.toMatchObject({ reason: "invalid-schema" });

    const xssFaq = structuredClone(buildSeedBootstrap());
    const firstFaq = xssFaq.blocks.cessao.faq.items[0];
    const firstPara = firstFaq?.paragraphs[0];
    const firstSeg = firstPara?.segments[0];
    if (firstSeg) {
      firstSeg.text = "Texto com <script>alert(1)</script> proibido";
    }
    const failXssFaq: typeof fetch = async () =>
      new Response(JSON.stringify(xssFaq), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    await expect(
      fetchCmsBootstrap(
        "http://127.0.0.1:9999/api/v1/public/bootstrap",
        failXssFaq,
      ),
    ).rejects.toMatchObject({ reason: "invalid-schema" });
  });

  it("computes dynamic puzzle gallery grid tracks from real photo ratios", () => {
    const tracks = computeAlbumRowGridTracks([
      {
        image: {
          src: "https://media.servosdoespiritosanto.com/caminho/a.webp",
          width: 900,
          height: 1200,
        },
        orientation: "landscape",
      },
      {
        image: {
          src: "https://media.servosdoespiritosanto.com/caminho/b.webp",
          width: 1200,
          height: 800,
        },
        orientation: "portrait",
      },
    ]);

    expect(tracks.desktop).toBe("0.7500fr 1.5000fr");
    expect(tracks.mobile).toBe("1.5000fr");

    const allLandscape = computeAlbumRowGridTracks([
      {
        image: {
          src: "https://media.servosdoespiritosanto.com/caminho/c.webp",
          width: 1600,
          height: 900,
        },
        orientation: "landscape",
      },
    ]);
    expect(allLandscape.desktop).toBe("1.7778fr");
    expect(allLandscape.mobile).toBe("1.7778fr");
  });

  it("defaults to remote mode in production and fails closed when CMS URL is missing", () => {
    vi.stubEnv("PUBLIC_CMS_MODE", "");
    vi.stubEnv("PUBLIC_CMS_URL", "");
    vi.stubEnv("PUBLIC_API_URL", "");

    expect(getCmsMode(true)).toBe("remote");
    expect(getCmsMode(false)).toBe("local");
    expect(() => getCmsBootstrapUrl()).toThrow(
      new CmsUnavailableError("missing-cms-url"),
    );

    vi.stubEnv("PUBLIC_CMS_URL", "https://admin.servosdoespiritosanto.com");
    expect(getCmsBootstrapUrl()).toBe(
      "https://admin.servosdoespiritosanto.com/api/v1/public/bootstrap",
    );
  });

  it("emits valid cms-build.json payload in local mode", async () => {
    vi.stubEnv("PUBLIC_CMS_MODE", "local");
    const { GET } = await import("../pages/cms-build.json");
    const response = await GET({} as Parameters<typeof GET>[0]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    const body = (await response.json()) as {
      mode: string;
      generatedAt: string | null;
      builtAt: string;
    };
    expect(body.mode).toBe("local");
    expect(body.generatedAt).toBeNull();
    expect(Number.isNaN(Date.parse(body.builtAt))).toBe(false);
  });
});
