import type { MediaKind, MediaMimeType } from "@missao-servos/contracts";

export interface InspectedMedia {
  kind: MediaKind;
  mimeType: MediaMimeType;
  width: number | null;
  height: number | null;
}

const MP4_BRANDS = new Set([
  "isom",
  "iso2",
  "mp41",
  "mp42",
  "M4V ",
  "avc1",
  "qt  ",
  "MSNV",
  "dash",
]);

const AVIF_BRANDS = new Set(["avif", "avis"]);

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  if (start + length > bytes.length) return "";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[start + i] ?? 0);
  }
  return out;
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] ?? 0) << 8) | (bytes[offset + 1] ?? 0);
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);
}

function readUint24LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] ?? 0) |
    ((bytes[offset + 1] ?? 0) << 8) |
    ((bytes[offset + 2] ?? 0) << 16)
  );
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    (((bytes[offset] ?? 0) << 24) >>> 0) +
    ((bytes[offset + 1] ?? 0) << 16) +
    ((bytes[offset + 2] ?? 0) << 8) +
    (bytes[offset + 3] ?? 0)
  );
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] ?? 0) +
    ((bytes[offset + 1] ?? 0) << 8) +
    ((bytes[offset + 2] ?? 0) << 16) +
    (((bytes[offset + 3] ?? 0) << 24) >>> 0)
  );
}

function parsePng(bytes: Uint8Array): InspectedMedia | null {
  if (bytes.length < 24) return null;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return null;
  }
  if (readAscii(bytes, 12, 4) !== "IHDR") return null;
  const width = readUint32BE(bytes, 16);
  const height = readUint32BE(bytes, 20);
  return {
    kind: "image",
    mimeType: "image/png",
    width: width > 0 ? width : null,
    height: height > 0 ? height : null,
  };
}

function parseJpeg(bytes: Uint8Array): InspectedMedia | null {
  if (bytes.length < 4) return null;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return null;
  }

  let offset = 2;
  let width: number | null = null;
  let height: number | null = null;

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }
    const marker = bytes[offset];
    if (marker === undefined || marker === 0xd9 || marker === 0xda) {
      break;
    }
    offset += 1;

    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }

    if (offset + 2 > bytes.length) break;
    const segmentLength = readUint16BE(bytes, offset);
    if (segmentLength < 2) break;

    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;

    if (isSof && offset + 7 <= bytes.length) {
      const h = readUint16BE(bytes, offset + 3);
      const w = readUint16BE(bytes, offset + 5);
      if (w > 0 && h > 0) {
        width = w;
        height = h;
      }
      break;
    }

    offset += segmentLength;
  }

  return {
    kind: "image",
    mimeType: "image/jpeg",
    width,
    height,
  };
}

function parseWebp(bytes: Uint8Array): InspectedMedia | null {
  if (bytes.length < 16) return null;
  if (readAscii(bytes, 0, 4) !== "RIFF" || readAscii(bytes, 8, 4) !== "WEBP") {
    return null;
  }

  let offset = 12;
  let width: number | null = null;
  let height: number | null = null;

  while (offset + 8 <= bytes.length) {
    const chunkId = readAscii(bytes, offset, 4);
    const chunkSize = readUint32LE(bytes, offset + 4);
    const payload = offset + 8;

    if (chunkId === "VP8X" && payload + 10 <= bytes.length) {
      const w = readUint24LE(bytes, payload + 4) + 1;
      const h = readUint24LE(bytes, payload + 7) + 1;
      if (w > 0 && h > 0) {
        width = w;
        height = h;
      }
      break;
    }

    if (chunkId === "VP8L" && payload + 5 <= bytes.length) {
      if (bytes[payload] === 0x2f) {
        const b1 = bytes[payload + 1] ?? 0;
        const b2 = bytes[payload + 2] ?? 0;
        const b3 = bytes[payload + 3] ?? 0;
        const b4 = bytes[payload + 4] ?? 0;
        const w = 1 + (((b2 & 0x3f) << 8) | b1);
        const h = 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6));
        if (w > 0 && h > 0) {
          width = w;
          height = h;
        }
      }
      break;
    }

    if (chunkId === "VP8 " && payload + 10 <= bytes.length) {
      if (
        bytes[payload + 3] === 0x9d &&
        bytes[payload + 4] === 0x01 &&
        bytes[payload + 5] === 0x2a
      ) {
        const w = readUint16LE(bytes, payload + 6) & 0x3fff;
        const h = readUint16LE(bytes, payload + 8) & 0x3fff;
        if (w > 0 && h > 0) {
          width = w;
          height = h;
        }
      }
      break;
    }

    offset = payload + chunkSize + (chunkSize % 2);
  }

  return {
    kind: "image",
    mimeType: "image/webp",
    width,
    height,
  };
}

function findAvifIspeDimensions(bytes: Uint8Array): {
  width: number | null;
  height: number | null;
} {
  // Varredura limitada por box "ispe" dentro dos primeiros bytes lidos do arquivo.
  const limit = Math.min(bytes.length - 16, 65_536);
  for (let i = 4; i <= limit; i++) {
    if (
      bytes[i] === 0x69 && // i
      bytes[i + 1] === 0x73 && // s
      bytes[i + 2] === 0x70 && // p
      bytes[i + 3] === 0x65 // e
    ) {
      const boxSize = readUint32BE(bytes, i - 4);
      if (boxSize >= 20 && i + 16 <= bytes.length) {
        const width = readUint32BE(bytes, i + 8);
        const height = readUint32BE(bytes, i + 12);
        if (width > 0 && height > 0 && width <= 32_768 && height <= 32_768) {
          return { width, height };
        }
      }
    }
  }
  return { width: null, height: null };
}

function parseIsoBmff(bytes: Uint8Array): InspectedMedia | null {
  if (bytes.length < 12) return null;
  const boxSize = readUint32BE(bytes, 0);
  if (readAscii(bytes, 4, 4) !== "ftyp") return null;
  if (boxSize < 16 || boxSize > 4096) return null;

  const end = Math.min(boxSize, bytes.length);
  const brands: string[] = [];
  const majorBrand = readAscii(bytes, 8, 4);
  if (majorBrand) brands.push(majorBrand);

  for (let offset = 16; offset + 4 <= end; offset += 4) {
    brands.push(readAscii(bytes, offset, 4));
  }

  if (brands.some((brand) => AVIF_BRANDS.has(brand))) {
    const dims = findAvifIspeDimensions(bytes);
    return {
      kind: "image",
      mimeType: "image/avif",
      width: dims.width,
      height: dims.height,
    };
  }

  if (brands.some((brand) => MP4_BRANDS.has(brand))) {
    return {
      kind: "video",
      mimeType: "video/mp4",
      width: null,
      height: null,
    };
  }

  return null;
}

export function inspectMediaBuffer(bytes: Uint8Array): InspectedMedia | null {
  if (bytes.length < 12) return null;

  const png = parsePng(bytes);
  if (png) return png;

  const jpeg = parseJpeg(bytes);
  if (jpeg) return jpeg;

  const webp = parseWebp(bytes);
  if (webp) return webp;

  const bmff = parseIsoBmff(bytes);
  if (bmff) return bmff;

  // Qualquer outro conteúdo (incluindo SVG/XML/HTML/texto) é rejeitado.
  return null;
}

export function extensionForMime(mimeType: MediaMimeType): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    case "video/mp4":
      return "mp4";
  }
}
