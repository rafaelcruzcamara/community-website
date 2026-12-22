import { z } from "zod";
import {
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SafeHrefSchema,
  SlugSchema,
  StatItemSchema,
} from "../common";

export const CaminhoHeroBlockSchema = z
  .object({
    label: z.string().max(60),
    titleLine1: z.string().trim().min(1).max(60),
    titleStroke: z.string().trim().min(1).max(60),
    image: PublicMediaRefSchema,
    imageAlt: z.string().trim().min(1).max(220),
    imageObjectPosition: ObjectPositionSchema,
  })
  .strict();

export const CaminhoStatsBlockSchema = z
  .object({
    items: z.tuple([StatItemSchema, StatItemSchema]),
  })
  .strict();

export const StoryChapterSchema = z
  .object({
    id: SlugSchema,
    number: z.string().max(10).optional(),
    title: z.string().trim().min(1).max(80),
    text: z.string().trim().min(1).max(600),
    align: z.enum(["left", "right"]),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const CaminhoCapitulosBlockSchema = z
  .object({
    items: z.tuple([
      StoryChapterSchema,
      StoryChapterSchema,
      StoryChapterSchema,
    ]),
  })
  .strict();

export const CaminhoCitacaoBlockSchema = z
  .object({
    text: z.string().trim().min(1).max(360),
    author: z.string().trim().min(1).max(120),
  })
  .strict();

export const CaminhoAlbumPhotoSchema = z
  .object({
    id: SlugSchema,
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    row: z.enum(["top", "bottom"]),
    orientation: z.enum(["landscape", "portrait"]),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const CaminhoAlbumBlockSchema = z
  .object({
    items: z.array(CaminhoAlbumPhotoSchema).min(1).max(12),
  })
  .strict();

export const CaminhoCtaBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(320),
    buttonLabel: z.string().trim().min(1).max(60),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
  })
  .strict();

export const CaminhoPageBlocksSchema = z
  .object({
    hero: CaminhoHeroBlockSchema,
    stats: CaminhoStatsBlockSchema,
    capitulos: CaminhoCapitulosBlockSchema,
    citacao: CaminhoCitacaoBlockSchema,
    album: CaminhoAlbumBlockSchema,
    cta: CaminhoCtaBlockSchema,
  })
  .strict();

export type CaminhoPageBlocks = z.infer<typeof CaminhoPageBlocksSchema>;
