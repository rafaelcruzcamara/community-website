import { z } from "zod";
import {
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SafeHrefSchema,
  SlugSchema,
} from "../common";

export const HallelHeroBlockSchema = z
  .object({
    metaTitle: z.string().trim().min(1).max(100),
    metaDescription: z.string().trim().min(1).max(260),
    srTitle: z.string().trim().min(1).max(100),
    href: SafeHrefSchema.optional(),
    bannerImage: PublicMediaRefSchema,
    bannerAlt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const HallelFrasesBlockSchema = z
  .object({
    opening: z
      .object({
        quote: z.string().trim().min(1).max(360),
        author: z.string().trim().min(1).max(120),
      })
      .strict(),
    closing: z
      .object({
        quote: z.string().trim().min(1).max(200),
      })
      .strict(),
  })
  .strict();

export const HallelMediaRowSchema = z.enum(["top", "middle", "bottom"]);

export const HallelImageItemSchema = z
  .object({
    type: z.literal("image"),
    id: SlugSchema,
    row: HallelMediaRowSchema,
    ariaLabel: z.string().trim().min(1).max(160),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const HallelVideoItemSchema = z
  .object({
    type: z.literal("video"),
    id: SlugSchema,
    row: HallelMediaRowSchema,
    ariaLabel: z.string().trim().min(1).max(160),
    src: SafeHrefSchema,
    poster: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const HallelMediaItemSchema = z.discriminatedUnion("type", [
  HallelImageItemSchema,
  HallelVideoItemSchema,
]);

export const HallelGaleriaBlockSchema = z
  .object({
    items: z.array(HallelMediaItemSchema).min(1).max(12),
  })
  .strict();

export const HallelCtaBlockSchema = z
  .object({
    title: z.string().trim().max(120),
    description: z.string().trim().min(1).max(320),
    buttonLabel: z.string().trim().min(1).max(60),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
  })
  .strict();

export const HallelPageBlocksSchema = z
  .object({
    hero: HallelHeroBlockSchema,
    frases: HallelFrasesBlockSchema,
    galeria: HallelGaleriaBlockSchema,
    cta: HallelCtaBlockSchema,
  })
  .strict();

export type HallelPageBlocks = z.infer<typeof HallelPageBlocksSchema>;
