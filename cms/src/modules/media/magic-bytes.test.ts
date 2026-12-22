import {
  formatFileSize,
  formatObjectPosition,
  parseObjectPosition,
} from "@/components/media/focal-point";
import { describe, expect, it } from "vitest";
import { extensionForMime, inspectMediaBuffer } from "./magic-bytes";

function makePng(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(32);
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(buf.buffer);
  view.setUint32(8, 13, false);
  buf.set([0x49, 0x48, 0x44, 0x52], 12); // IHDR
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return buf;
}

function makeJpeg(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(20);
  const view = new DataView(buf.buffer);
  buf.set([0xff, 0xd8, 0xff, 0xc0], 0); // SOI + SOF0
  view.setUint16(4, 11, false);
  buf[6] = 8; // precision
  view.setUint16(7, height, false);
  view.setUint16(9, width, false);
  buf.set([0xff, 0xd9], 18); // EOI
  return buf;
}

function makeWebpVp8x(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(30);
  const view = new DataView(buf.buffer);
  buf.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  view.setUint32(4, 22, true);
  buf.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  buf.set([0x56, 0x50, 0x38, 0x58], 12); // VP8X
  view.setUint32(16, 10, true);
  const w = width - 1;
  const h = height - 1;
  buf[24] = w & 0xff;
  buf[25] = (w >> 8) & 0xff;
  buf[26] = (w >> 16) & 0xff;
  buf[27] = h & 0xff;
  buf[28] = (h >> 8) & 0xff;
  buf[29] = (h >> 16) & 0xff;
  return buf;
}

function makeWebpVp8l(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(25);
  const view = new DataView(buf.buffer);
  buf.set([0x52, 0x49, 0x46, 0x46], 0);
  view.setUint32(4, 17, true);
  buf.set([0x57, 0x45, 0x42, 0x50], 8);
  buf.set([0x56, 0x50, 0x38, 0x4c], 12); // VP8L
  view.setUint32(16, 5, true);
  buf[20] = 0x2f;
  const w = width - 1;
  const h = height - 1;
  buf[21] = w & 0xff;
  buf[22] = ((w >> 8) & 0x3f) | ((h & 0x03) << 6);
  buf[23] = (h >> 2) & 0xff;
  buf[24] = (h >> 10) & 0x0f;
  return buf;
}

function makeWebpVp8(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(30);
  const view = new DataView(buf.buffer);
  buf.set([0x52, 0x49, 0x46, 0x46], 0);
  view.setUint32(4, 22, true);
  buf.set([0x57, 0x45, 0x42, 0x50], 8);
  buf.set([0x56, 0x50, 0x38, 0x20], 12); // VP8 
  view.setUint32(16, 10, true);
  buf.set([0x9d, 0x01, 0x2a], 23);
  view.setUint16(26, width, true);
  view.setUint16(28, height, true);
  return buf;
}

function makeAvif(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(44);
  const view = new DataView(buf.buffer);
  view.setUint32(0, 20, false);
  buf.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  buf.set([0x61, 0x76, 0x69, 0x66], 8); // avif
  buf.set([0x6d, 0x69, 0x66, 0x31], 16); // mif1
  view.setUint32(20, 20, false);
  buf.set([0x69, 0x73, 0x70, 0x65], 24); // ispe
  view.setUint32(32, width, false);
  view.setUint32(36, height, false);
  return buf;
}

function makeMp4(): Uint8Array {
  const buf = new Uint8Array(24);
  const view = new DataView(buf.buffer);
  view.setUint32(0, 20, false);
  buf.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  buf.set([0x69, 0x73, 0x6f, 0x6d], 8); // isom
  buf.set([0x6d, 0x70, 0x34, 0x32], 16); // mp42
  return buf;
}

describe("magic-bytes inspection", () => {
  it("identifies PNG, JPEG, WebP (VP8/VP8L/VP8X), AVIF, and MP4 with dimensions", () => {
    expect(inspectMediaBuffer(makePng(1200, 400))).toEqual({
      kind: "image",
      mimeType: "image/png",
      width: 1200,
      height: 400,
    });
    expect(inspectMediaBuffer(makeJpeg(1600, 900))).toEqual({
      kind: "image",
      mimeType: "image/jpeg",
      width: 1600,
      height: 900,
    });
    expect(inspectMediaBuffer(makeWebpVp8x(1080, 1350))).toEqual({
      kind: "image",
      mimeType: "image/webp",
      width: 1080,
      height: 1350,
    });
    expect(inspectMediaBuffer(makeWebpVp8l(800, 600))).toEqual({
      kind: "image",
      mimeType: "image/webp",
      width: 800,
      height: 600,
    });
    expect(inspectMediaBuffer(makeWebpVp8(640, 360))).toEqual({
      kind: "image",
      mimeType: "image/webp",
      width: 640,
      height: 360,
    });
    expect(inspectMediaBuffer(makeAvif(1280, 720))).toEqual({
      kind: "image",
      mimeType: "image/avif",
      width: 1280,
      height: 720,
    });
    expect(inspectMediaBuffer(makeMp4())).toEqual({
      kind: "video",
      mimeType: "video/mp4",
      width: null,
      height: null,
    });
  });

  it("rejects SVG, XML, HTML, plain text, and truncated payloads", () => {
    const encoder = new TextEncoder();
    expect(
      inspectMediaBuffer(encoder.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')),
    ).toBeNull();
    expect(
      inspectMediaBuffer(encoder.encode('<?xml version="1.0"?><svg></svg>')),
    ).toBeNull();
    expect(
      inspectMediaBuffer(encoder.encode("<!DOCTYPE html><script>alert(1)</script>")),
    ).toBeNull();
    expect(inspectMediaBuffer(encoder.encode("fake png bytes"))).toBeNull();
    expect(inspectMediaBuffer(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
  });

  it("maps mime types to canonical extensions", () => {
    expect(extensionForMime("image/jpeg")).toBe("jpg");
    expect(extensionForMime("image/png")).toBe("png");
    expect(extensionForMime("image/webp")).toBe("webp");
    expect(extensionForMime("image/avif")).toBe("avif");
    expect(extensionForMime("video/mp4")).toBe("mp4");
  });
});

describe("focal-point helpers", () => {
  it("parses and formats objectPosition safely", () => {
    expect(parseObjectPosition("center center")).toEqual({ x: 50, y: 50 });
    expect(parseObjectPosition("center 24%")).toEqual({ x: 50, y: 24 });
    expect(parseObjectPosition("left bottom")).toEqual({ x: 0, y: 100 });
    expect(parseObjectPosition("150% -10%")).toEqual({ x: 100, y: 0 });
    expect(formatObjectPosition({ x: 33.4, y: 78.6 })).toBe("33% 79%");
    expect(formatFileSize(512)).toBe("1 KB");
    expect(formatFileSize(2 * 1024 * 1024)).toBe("2,0 MB");
  });
});
