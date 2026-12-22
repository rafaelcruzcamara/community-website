import type { MediaKind } from "@missao-servos/contracts";
import { AppApiError } from "@/lib/api-error";
import { getOptionalCloudinaryEnv, getOptionalR2Env } from "@/lib/env";
import { createCloudinaryStorageClient } from "./cloudinary";
import { getR2StorageClient } from "./r2";

export type UploadMethod = "PUT" | "POST_MULTIPART";

export interface CreateUploadTargetParams {
  key: string;
  kind: MediaKind;
  contentType: string;
  contentLength: number;
  expiresInSeconds: number;
}

export interface UploadTarget {
  uploadMethod: UploadMethod;
  uploadUrl: string;
  uploadFields?: Record<string, string>;
}

export interface HeadObjectResult {
  contentLength: number;
  contentType?: string;
}

export interface StoredObjectInspection {
  format: string;
  resourceType: string;
  contentLength: number;
  width: number | null;
  height: number | null;
}

export interface MediaStorageClient {
  provider?: "cloudinary" | "r2";
  publicBaseUrl: string;
  buildPublicUrl?(key: string, kind: MediaKind): string;
  createUploadTarget?(params: CreateUploadTargetParams): Promise<UploadTarget>;
  createPresignedPutUrl?(params: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds: number;
  }): Promise<string>;
  inspectStoredObject?(
    key: string,
    kind?: MediaKind,
  ): Promise<StoredObjectInspection | null>;
  headObject(key: string, kind?: MediaKind): Promise<HeadObjectResult | null>;
  readHeadBytes(
    key: string,
    maxBytes: number,
    kind?: MediaKind,
  ): Promise<Uint8Array>;
  deleteObject(key: string, kind?: MediaKind): Promise<void>;
}

let cachedStorageClient: MediaStorageClient | undefined;

export function getMediaStorageClient(): MediaStorageClient {
  if (cachedStorageClient) return cachedStorageClient;

  const cloudinaryEnv = getOptionalCloudinaryEnv();
  if (cloudinaryEnv) {
    cachedStorageClient = createCloudinaryStorageClient(cloudinaryEnv);
    return cachedStorageClient;
  }

  const r2Env = getOptionalR2Env();
  if (r2Env) {
    cachedStorageClient = getR2StorageClient();
    return cachedStorageClient;
  }

  throw new AppApiError(
    "INTERNAL_ERROR",
    "Armazenamento de mídia não configurado no servidor. Preencha CLOUDINARY_* (ou R2_*) no .env.",
  );
}
