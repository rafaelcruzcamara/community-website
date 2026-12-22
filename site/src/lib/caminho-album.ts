import type { ManagedImageSource } from "../types/content";

export interface AlbumPhotoLike {
  image: ManagedImageSource;
  orientation: "landscape" | "portrait";
}

function clampRatio(ratio: number): number {
  return Math.min(Math.max(ratio, 0.5), 2.5);
}

function hasValidDimensions(
  image: ManagedImageSource,
): image is ManagedImageSource & { width: number; height: number } {
  return (
    typeof image.width === "number" &&
    typeof image.height === "number" &&
    Number.isFinite(image.width) &&
    Number.isFinite(image.height) &&
    image.width > 0 &&
    image.height > 0
  );
}

export function getPhotoAspectRatio(
  image: ManagedImageSource,
  orientation: "landscape" | "portrait" = "landscape",
): number {
  if (hasValidDimensions(image)) {
    return clampRatio(image.width / image.height);
  }
  return orientation === "portrait" ? 3 / 4 : 4 / 3;
}

export function formatTileRatioCss(
  image: ManagedImageSource,
  orientation: "landscape" | "portrait" = "landscape",
): string {
  if (hasValidDimensions(image)) {
    return `${image.width} / ${image.height}`;
  }
  return orientation === "portrait" ? "3 / 4" : "4 / 3";
}

export function computeAlbumRowGridTracks(
  photos: ReadonlyArray<AlbumPhotoLike>,
): { desktop: string; mobile: string } {
  if (photos.length === 0) {
    return { desktop: "1fr", mobile: "1fr" };
  }

  const desktop = photos
    .map(
      (photo) =>
        `${getPhotoAspectRatio(photo.image, photo.orientation).toFixed(4)}fr`,
    )
    .join(" ");

  const portraits = photos.filter((photo) => photo.orientation !== "landscape");
  const mobileSource = portraits.length > 0 ? portraits : photos;
  const mobile =
    mobileSource.length > 2
      ? "repeat(2, minmax(0, 1fr))"
      : mobileSource
          .map(
            (photo) =>
              `${getPhotoAspectRatio(photo.image, photo.orientation).toFixed(4)}fr`,
          )
          .join(" ");

  return { desktop, mobile };
}
