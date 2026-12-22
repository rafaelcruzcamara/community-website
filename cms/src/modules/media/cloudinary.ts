import crypto from "node:crypto";
import type { MediaKind } from "@missao-servos/contracts";
import type { CloudinaryEnv } from "@/lib/env";
import type { MediaStorageClient } from "./storage";

export function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string,
): string {
  const canonical = Object.keys(params)
    .sort()
    .filter((key) => params[key] !== undefined && params[key] !== "")
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${canonical}${apiSecret}`)
    .digest("hex");
}

export function stripStorageExtension(storageKey: string): {
  stem: string;
  ext: string;
} {
  const lastSlash = storageKey.lastIndexOf("/");
  const lastDot = storageKey.lastIndexOf(".");
  if (lastDot > lastSlash) {
    return {
      stem: storageKey.slice(0, lastDot),
      ext: storageKey.slice(lastDot + 1).toLowerCase(),
    };
  }
  return { stem: storageKey, ext: "" };
}

export function buildCloudinaryPublicId(
  prefix: string,
  storageKey: string,
): string {
  const cleanPrefix = prefix.replace(/^\/+|\/+$/g, "");
  const { stem } = stripStorageExtension(storageKey);
  return cleanPrefix ? `${cleanPrefix}/${stem}` : stem;
}

export function buildCloudinaryDeliveryUrl(
  cloudName: string,
  kind: MediaKind,
  prefix: string,
  storageKey: string,
): string {
  const cleanPrefix = prefix.replace(/^\/+|\/+$/g, "");
  const { stem, ext } = stripStorageExtension(storageKey);
  const resourcePath = cleanPrefix ? `${cleanPrefix}/${stem}` : stem;
  const suffix = ext ? `.${ext}` : "";
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/${kind}/upload/${resourcePath}${suffix}`;
}

const ALLOWED_FORMATS_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg,jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "video/mp4": "mp4",
};

function parseContentRangeTotal(headerValue: string | null): number {
  if (!headerValue) return 0;
  const slashIndex = headerValue.lastIndexOf("/");
  if (slashIndex === -1) return 0;
  const total = Number.parseInt(headerValue.slice(slashIndex + 1), 10);
  return Number.isFinite(total) && total > 0 ? total : 0;
}

async function readStreamCapped(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array> {
  if (!response.body) {
    const buffer = new Uint8Array(await response.arrayBuffer());
    return buffer.byteLength > maxBytes ? buffer.subarray(0, maxBytes) : buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const remaining = maxBytes - total;
      const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
      chunks.push(slice);
      total += slice.byteLength;
      if (total >= maxBytes) {
        await reader.cancel();
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

export function createCloudinaryStorageClient(
  env: CloudinaryEnv,
  fetchImpl: typeof fetch = fetch,
): MediaStorageClient {
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;
  const prefix = env.CLOUDINARY_FOLDER_PREFIX;
  const publicBaseUrl = `https://res.cloudinary.com/${encodeURIComponent(cloudName)}`;
  const basicAuthHeader = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`;

  return {
    provider: "cloudinary",
    publicBaseUrl,
    buildPublicUrl(key, kind) {
      return buildCloudinaryDeliveryUrl(cloudName, kind, prefix, key);
    },
    async createUploadTarget(params) {
      const allowedFormats = ALLOWED_FORMATS_BY_MIME[params.contentType];
      if (!allowedFormats) {
        throw new Error(
          `Formato MIME não suportado para upload no Cloudinary: ${params.contentType}.`,
        );
      }

      const publicId = buildCloudinaryPublicId(prefix, params.key);
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signedParams = {
        allowed_formats: allowedFormats,
        overwrite: "false",
        public_id: publicId,
        timestamp,
      };
      const signature = signCloudinaryParams(signedParams, apiSecret);

      return {
        uploadMethod: "POST_MULTIPART",
        uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${params.kind}/upload`,
        uploadFields: {
          api_key: apiKey,
          timestamp,
          signature,
          public_id: publicId,
          overwrite: "false",
          allowed_formats: allowedFormats,
        },
      };
    },
    async inspectStoredObject(key, kind = "image") {
      const publicId = buildCloudinaryPublicId(prefix, key);
      const encodedPublicId = publicId
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/");
      const resourceUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/${kind}/upload/${encodedPublicId}`;

      const response = await fetchImpl(resourceUrl, {
        method: "GET",
        headers: {
          Authorization: basicAuthHeader,
        },
        signal: AbortSignal.timeout(10_000),
      });

      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(
          `Falha ao inspecionar arquivo no Cloudinary (HTTP ${response.status}).`,
        );
      }

      const payload = (await response.json()) as {
        format?: unknown;
        resource_type?: unknown;
        bytes?: unknown;
        width?: unknown;
        height?: unknown;
      };

      return {
        format:
          typeof payload.format === "string"
            ? payload.format.trim().toLowerCase()
            : "",
        resourceType:
          typeof payload.resource_type === "string"
            ? payload.resource_type.trim().toLowerCase()
            : "",
        contentLength:
          typeof payload.bytes === "number" && Number.isFinite(payload.bytes)
            ? payload.bytes
            : 0,
        width:
          typeof payload.width === "number" && payload.width > 0
            ? payload.width
            : null,
        height:
          typeof payload.height === "number" && payload.height > 0
            ? payload.height
            : null,
      };
    },
    async headObject(key, kind = "image") {
      const url = buildCloudinaryDeliveryUrl(cloudName, kind, prefix, key);
      const headRes = await fetchImpl(url, {
        method: "HEAD",
        signal: AbortSignal.timeout(10_000),
      });
      if (headRes.status === 404) return null;
      if (headRes.ok) {
        const len = Number.parseInt(
          headRes.headers.get("content-length") ?? "0",
          10,
        );
        if (Number.isFinite(len) && len > 0) {
          return {
            contentLength: len,
            contentType: headRes.headers.get("content-type") ?? undefined,
          };
        }
      }

      // Fallback Range 0-0 caso o CDN omita Content-Length no HEAD.
      const rangeRes = await fetchImpl(url, {
        method: "GET",
        headers: { Range: "bytes=0-0" },
        signal: AbortSignal.timeout(10_000),
      });
      if (rangeRes.status === 404) return null;
      if (!rangeRes.ok) return null;
      const total = parseContentRangeTotal(
        rangeRes.headers.get("content-range"),
      );
      const fallbackLen = Number.parseInt(
        rangeRes.headers.get("content-length") ?? "0",
        10,
      );
      return {
        contentLength: total > 0 ? total : Math.max(0, fallbackLen),
        contentType: rangeRes.headers.get("content-type") ?? undefined,
      };
    },
    async readHeadBytes(key, maxBytes, kind = "image") {
      const url = buildCloudinaryDeliveryUrl(cloudName, kind, prefix, key);
      const response = await fetchImpl(url, {
        method: "GET",
        headers: { Range: `bytes=0-${Math.max(0, maxBytes - 1)}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        throw new Error(`Falha ao ler arquivo no Cloudinary (HTTP ${response.status}).`);
      }
      return readStreamCapped(response, maxBytes);
    },
    async deleteObject(key, kind = "image") {
      const publicId = buildCloudinaryPublicId(prefix, key);
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signedParams = {
        invalidate: "true",
        public_id: publicId,
        timestamp,
      };
      const signature = signCloudinaryParams(signedParams, apiSecret);

      const form = new URLSearchParams({
        api_key: apiKey,
        timestamp,
        signature,
        public_id: publicId,
        invalidate: "true",
      });

      const response = await fetchImpl(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${kind}/destroy`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: form.toString(),
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (!response.ok) {
        throw new Error(`Falha ao remover mídia no Cloudinary (HTTP ${response.status}).`);
      }
    },
  };
}
