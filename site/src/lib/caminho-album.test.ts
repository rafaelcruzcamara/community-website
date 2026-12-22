import { describe, expect, it } from "vitest";
import {
  computeAlbumRowGridTracks,
  formatTileRatioCss,
  getPhotoAspectRatio,
} from "./caminho-album";

describe("caminho-album grid helpers", () => {
  it("handles missing, zero, negative, and non-finite dimensions safely", () => {
    expect(
      getPhotoAspectRatio({ src: "/a.webp", width: 0, height: 0 }, "portrait"),
    ).toBe(0.75);
    expect(
      getPhotoAspectRatio(
        { src: "/a.webp", width: Infinity, height: 800 },
        "landscape",
      ),
    ).toBe(4 / 3);
    expect(formatTileRatioCss({ src: "/a.webp" }, "portrait")).toBe("3 / 4");
    expect(formatTileRatioCss({ src: "/a.webp" }, "landscape")).toBe("4 / 3");
  });

  it("clamps extreme aspect ratios to [0.5, 2.5]", () => {
    expect(
      getPhotoAspectRatio({ src: "/wide.webp", width: 8000, height: 1000 }),
    ).toBe(2.5);
    expect(
      getPhotoAspectRatio({ src: "/tall.webp", width: 1000, height: 8000 }),
    ).toBe(0.5);
  });

  it("caps mobile columns to 2-up when a row has more than 2 portraits", () => {
    const threePortraits = [1, 2, 3].map((n) => ({
      image: { src: `/p${n}.webp`, width: 900, height: 1200 },
      orientation: "portrait" as const,
    }));
    const tracks = computeAlbumRowGridTracks(threePortraits);
    expect(tracks.desktop).toBe("0.7500fr 0.7500fr 0.7500fr");
    expect(tracks.mobile).toBe("repeat(2, minmax(0, 1fr))");

    expect(computeAlbumRowGridTracks([])).toEqual({
      desktop: "1fr",
      mobile: "1fr",
    });
  });
});
