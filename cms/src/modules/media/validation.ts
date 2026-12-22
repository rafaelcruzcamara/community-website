import {
  IsoDateTimeSchema,
  MediaFolderSchema,
  MediaKindSchema,
  UuidSchema,
} from "@missao-servos/contracts";
import { z } from "zod";

export const ConfirmMediaInputSchema = z
  .object({
    mediaId: UuidSchema,
  })
  .strict();

export type ConfirmMediaInput = z.infer<typeof ConfirmMediaInputSchema>;

export const ListMediaQuerySchema = z
  .object({
    folder: MediaFolderSchema.optional(),
    kind: MediaKindSchema.optional(),
    limit: z.coerce.number().int().min(1).max(50).default(24),
    cursor: IsoDateTimeSchema.optional(),
  })
  .strict();

export type ListMediaQuery = z.infer<typeof ListMediaQuerySchema>;
