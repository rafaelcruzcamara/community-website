import { z } from "zod";
import {
  IsoDateTimeSchema,
  PublicMediaRefSchema,
  SafeHttpsUrlSchema,
  UuidSchema,
  type PublicMediaRef,
} from "./common";

export { PublicMediaRefSchema, type PublicMediaRef };

export const MEDIA_MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MEDIA_MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export const MEDIA_FOLDERS = [
  "home",
  "sobre",
  "fundacao",
  "caminho",
  "hallel",
  "chacara",
  "socio",
  "contato",
  "ads",
  "eventos",
  "brand",
] as const;

export const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const VIDEO_MIME_TYPES = ["video/mp4"] as const;

export const MEDIA_MIME_TYPES = [
  ...IMAGE_MIME_TYPES,
  ...VIDEO_MIME_TYPES,
] as const;

export const MEDIA_KINDS = ["image", "video"] as const;
export const MEDIA_STATUSES = ["pending", "ready", "failed"] as const;

export const MediaFolderSchema = z.enum(MEDIA_FOLDERS);
export const MediaKindSchema = z.enum(MEDIA_KINDS);
export const ImageMimeTypeSchema = z.enum(IMAGE_MIME_TYPES);
export const VideoMimeTypeSchema = z.enum(VIDEO_MIME_TYPES);
export const MediaMimeTypeSchema = z.enum(MEDIA_MIME_TYPES);
export const MediaStatusSchema = z.enum(MEDIA_STATUSES);

export type MediaFolder = z.infer<typeof MediaFolderSchema>;
export type MediaKind = z.infer<typeof MediaKindSchema>;
export type MediaMimeType = z.infer<typeof MediaMimeTypeSchema>;
export type MediaStatus = z.infer<typeof MediaStatusSchema>;

const IMAGE_MIME_SET = new Set<string>(IMAGE_MIME_TYPES);
const VIDEO_MIME_SET = new Set<string>(VIDEO_MIME_TYPES);

function validateMediaKindMimeAndSize(
  data: { kind: MediaKind; mimeType: MediaMimeType; sizeBytes: number },
  ctx: z.RefinementCtx,
): void {
  if (data.kind === "image") {
    if (!IMAGE_MIME_SET.has(data.mimeType)) {
      ctx.addIssue({
        code: "custom",
        path: ["mimeType"],
        message: "Imagens aceitam apenas JPEG, PNG, WebP ou AVIF.",
      });
    }
    if (data.sizeBytes > MEDIA_MAX_IMAGE_BYTES) {
      ctx.addIssue({
        code: "custom",
        path: ["sizeBytes"],
        message: "A imagem deve ter no máximo 10 MB.",
      });
    }
    return;
  }

  if (!VIDEO_MIME_SET.has(data.mimeType)) {
    ctx.addIssue({
      code: "custom",
      path: ["mimeType"],
      message: "Vídeos aceitam apenas MP4.",
    });
  }
  if (data.sizeBytes > MEDIA_MAX_VIDEO_BYTES) {
    ctx.addIssue({
      code: "custom",
      path: ["sizeBytes"],
      message: "O vídeo deve ter no máximo 25 MB.",
    });
  }
}

export const MediaStorageKeySchema = z
  .string()
  .min(3, "Chave de armazenamento inválida.")
  .max(300, "Chave de armazenamento muito longa.")
  .regex(
    /^[a-z0-9-]+\/[a-zA-Z0-9._-]+$/,
    "Chave de armazenamento inválida.",
  )
  .refine(
    (value) => !value.includes(".."),
    "Chave de armazenamento não pode conter '..'.",
  );

export const MediaAssetSchema = z
  .object({
    id: UuidSchema,
    storageKey: MediaStorageKeySchema,
    publicUrl: SafeHttpsUrlSchema,
    folder: MediaFolderSchema,
    kind: MediaKindSchema,
    mimeType: MediaMimeTypeSchema,
    sizeBytes: z.number().int().positive(),
    width: z.number().int().positive().nullable(),
    height: z.number().int().positive().nullable(),
    durationMs: z.number().int().positive().nullable(),
    altDefault: z.string().max(220),
    status: MediaStatusSchema,
    uploadedBy: UuidSchema,
    createdAt: IsoDateTimeSchema,
    deletedAt: IsoDateTimeSchema.nullable().optional(),
  })
  .strict()
  .superRefine(validateMediaKindMimeAndSize);

export type MediaAsset = z.infer<typeof MediaAssetSchema>;

export const MediaPresignInputSchema = z
  .object({
    folder: MediaFolderSchema,
    kind: MediaKindSchema,
    mimeType: MediaMimeTypeSchema,
    sizeBytes: z.number().int().positive(),
    altDefault: z.string().max(220).default(""),
  })
  .strict()
  .superRefine(validateMediaKindMimeAndSize);

export type MediaPresignInput = z.infer<typeof MediaPresignInputSchema>;

export const MediaUpdateInputSchema = z
  .object({
    altDefault: z.string().max(220).optional(),
    folder: MediaFolderSchema.optional(),
  })
  .strict();

export type MediaUpdateInput = z.infer<typeof MediaUpdateInputSchema>;
