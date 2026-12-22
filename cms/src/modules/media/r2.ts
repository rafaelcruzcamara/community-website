import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getR2Env } from "@/lib/env";
import type {
  CreateUploadTargetParams,
  HeadObjectResult,
  MediaStorageClient,
  UploadTarget,
} from "./storage";

export type { HeadObjectResult };

export interface PresignedPutParams {
  key: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds: number;
}

export interface R2StorageClient extends MediaStorageClient {
  publicBaseUrl: string;
  createPresignedPutUrl(params: PresignedPutParams): Promise<string>;
  headObject(key: string): Promise<HeadObjectResult | null>;
  readHeadBytes(key: string, maxBytes: number): Promise<Uint8Array>;
  deleteObject(key: string): Promise<void>;
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as {
    name?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    record.name === "NotFound" ||
    record.name === "NoSuchKey" ||
    record.$metadata?.httpStatusCode === 404
  );
}

let cachedClient: R2StorageClient | undefined;

export function getR2StorageClient(): R2StorageClient {
  if (cachedClient) return cachedClient;

  const env = getR2Env();
  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });

  const bucket = env.R2_BUCKET_NAME;
  const publicBaseUrl = env.R2_PUBLIC_BASE_URL.replace(/\/+$/, "");

  cachedClient = {
    provider: "r2",
    publicBaseUrl,
    buildPublicUrl(key) {
      return `${publicBaseUrl}/${key}`;
    },
    async createUploadTarget(params: CreateUploadTargetParams): Promise<UploadTarget> {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: params.key,
        ContentType: params.contentType,
        ContentLength: params.contentLength,
      });
      const uploadUrl = await getSignedUrl(s3, command, {
        expiresIn: params.expiresInSeconds,
      });
      return { uploadMethod: "PUT", uploadUrl };
    },
    async createPresignedPutUrl(params) {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: params.key,
        ContentType: params.contentType,
        ContentLength: params.contentLength,
      });
      return getSignedUrl(s3, command, { expiresIn: params.expiresInSeconds });
    },
    async headObject(key) {
      try {
        const result = await s3.send(
          new HeadObjectCommand({
            Bucket: bucket,
            Key: key,
          }),
        );
        return {
          contentLength: result.ContentLength ?? 0,
          contentType: result.ContentType,
        };
      } catch (error) {
        if (isNotFoundError(error)) return null;
        throw error;
      }
    },
    async readHeadBytes(key, maxBytes) {
      const result = await s3.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
          Range: `bytes=0-${Math.max(0, maxBytes - 1)}`,
        }),
      );
      if (!result.Body) return new Uint8Array();
      return result.Body.transformToByteArray();
    },
    async deleteObject(key) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
    },
  };

  return cachedClient;
}
