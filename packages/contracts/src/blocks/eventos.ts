import { z } from "zod";
import { SafeHrefSchema } from "../common";

export const EventosHeaderBlockSchema = z
  .object({
    metaTitle: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(100),
    subtitle: z.string().trim().min(1).max(260),
    emptyMessage: z.string().trim().min(1).max(240),
    emptyCtaLabel: z.string().trim().min(1).max(100),
    emptyCtaHref: SafeHrefSchema,
  })
  .strict();

export type EventosHeaderBlock = z.infer<typeof EventosHeaderBlockSchema>;

export const EventosPageBlocksSchema = z
  .object({
    header: EventosHeaderBlockSchema,
  })
  .strict();

export type EventosPageBlocks = z.infer<typeof EventosPageBlocksSchema>;
