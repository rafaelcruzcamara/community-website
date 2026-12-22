import { z } from "zod";
import {
  BannerCtaSchema,
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SafeYouTubeEmbedUrlSchema,
  SlugSchema,
  StatItemSchema,
} from "../common";

export const SobreHeroBlockSchema = z
  .object({
    kicker: z.string().max(60),
    title: z.string().trim().min(1).max(140),
    descriptionLines: z.array(z.string().trim().min(1).max(240)).min(1).max(4),
    image: PublicMediaRefSchema,
    imageAlt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    stats: z.tuple([StatItemSchema, StatItemSchema, StatItemSchema]),
  })
  .strict();

export const SobreMosaicoBlockSchema = z
  .object({
    carisma: z
      .object({
        label: z.string().trim().min(1).max(40),
        headline: z.string().max(220),
      })
      .strict(),
    missao: z
      .object({
        label: z.string().trim().min(1).max(40),
        text: z.string().max(400),
      })
      .strict(),
    profeciaLabel: z.string().trim().min(1).max(60),
    profecia: z.string().trim().min(1).max(600),
  })
  .strict();

export const SobreVideoBlockSchema = z
  .object({
    embedUrl: SafeYouTubeEmbedUrlSchema,
    title: z.string().trim().min(1).max(120),
  })
  .strict();

export const VocationalStepSchema = z
  .object({
    number: z.string().trim().min(1).max(10),
    title: z.string().trim().min(1).max(60),
    description: z.string().trim().min(1).max(320),
  })
  .strict();

export const SobreVocacionalBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(180),
    steps: z.tuple([
      VocationalStepSchema,
      VocationalStepSchema,
      VocationalStepSchema,
    ]),
  })
  .strict();

export const MembershipCardSchema = z
  .object({
    id: SlugSchema,
    badge: z.string().max(40),
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().trim().min(1).max(160),
    paragraphs: z.array(z.string().trim().min(1).max(500)).min(1).max(4),
    theme: z.enum(["dark", "light"]),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const SobrePertencasBlockSchema = z
  .object({
    kicker: z.string().max(60),
    title: z.string().trim().min(1).max(80),
    cards: z.tuple([
      MembershipCardSchema,
      MembershipCardSchema,
      MembershipCardSchema,
    ]),
  })
  .strict();

export const SobreCtaBlockSchema = BannerCtaSchema;

export const SobrePageBlocksSchema = z
  .object({
    hero: SobreHeroBlockSchema,
    mosaico: SobreMosaicoBlockSchema,
    video: SobreVideoBlockSchema,
    vocacional: SobreVocacionalBlockSchema,
    pertencas: SobrePertencasBlockSchema,
    cta: SobreCtaBlockSchema,
  })
  .strict();

export type SobrePageBlocks = z.infer<typeof SobrePageBlocksSchema>;
