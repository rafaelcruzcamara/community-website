import { z } from "zod";
import {
  BannerCtaSchema,
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SafeAnchorHrefSchema,
  SafeHrefSchema,
  SlugSchema,
  hasRawHtmlTag,
} from "../common";

export const CessaoHeroBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(500),
    quote: z.string().trim().min(1).max(260),
    cite: z.string().trim().min(1).max(120),
    image: PublicMediaRefSchema,
    imageAlt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    ctaLabel: z.string().trim().min(1).max(60),
    ctaHref: SafeHrefSchema,
    secondaryCtaLabel: z.string().trim().min(1).max(60),
    secondaryCtaHref: SafeAnchorHrefSchema,
  })
  .strict();

export const CessaoSpecSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    detail: z.string().trim().min(1).max(260),
  })
  .strict();

export const CessaoEstruturaBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(180),
    description: z.string().trim().min(1).max(600),
    specs: z.tuple([
      CessaoSpecSchema,
      CessaoSpecSchema,
      CessaoSpecSchema,
      CessaoSpecSchema,
    ]),
    image: PublicMediaRefSchema,
    imageAlt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const CESSAO_GALLERY_CATEGORIES = [
  "refeitorio",
  "externa",
  "capela",
  "alojamento",
] as const;

export const CessaoGalleryCategorySchema = z.enum(CESSAO_GALLERY_CATEGORIES);
export type CessaoGalleryCategory = z.infer<typeof CessaoGalleryCategorySchema>;

export const CessaoGalleryImageItemSchema = z
  .object({
    type: z.literal("image"),
    id: SlugSchema,
    category: CessaoGalleryCategorySchema,
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    label: z.string().trim().min(1).max(100),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const CessaoGalleryVideoItemSchema = z
  .object({
    type: z.literal("video"),
    id: SlugSchema,
    category: CessaoGalleryCategorySchema,
    src: SafeHrefSchema,
    poster: PublicMediaRefSchema.optional(),
    label: z.string().trim().min(1).max(100),
  })
  .strict();

export const CessaoGalleryItemSchema = z.discriminatedUnion("type", [
  CessaoGalleryImageItemSchema,
  CessaoGalleryVideoItemSchema,
]);

export const CessaoGaleriaBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(220),
    items: z.array(CessaoGalleryItemSchema).min(1).max(40),
  })
  .strict();

/**
 * FAQ estruturado sem HTML bruto (proíbe answerHtml e tags HTML em texto).
 */
export const FaqPlainTextSchema = z
  .string()
  .min(1, "Informe o texto do parágrafo.")
  .max(600, "O trecho do FAQ deve ter no máximo 600 caracteres.")
  .refine(
    (value) => !hasRawHtmlTag(value),
    "HTML bruto não é permitido no FAQ.",
  );

export const FaqSegmentSchema = z
  .object({
    text: FaqPlainTextSchema,
    bold: z.boolean().optional(),
    href: SafeHrefSchema.optional(),
    external: z.boolean().optional(),
  })
  .strict();

export const FaqParagraphSchema = z
  .object({
    segments: z.array(FaqSegmentSchema).min(1).max(12),
  })
  .strict();

export const CessaoFaqItemSchema = z
  .object({
    id: SlugSchema,
    question: z
      .string()
      .trim()
      .min(3)
      .max(200)
      .refine(
        (value) => !hasRawHtmlTag(value),
        "HTML bruto não é permitido na pergunta.",
      ),
    paragraphs: z.array(FaqParagraphSchema).min(1).max(8),
  })
  .strict();

export const CessaoFaqBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(220),
    items: z.array(CessaoFaqItemSchema).min(1).max(20),
  })
  .strict();

export const CessaoCtaBlockSchema = BannerCtaSchema;

export const CessaoPageBlocksSchema = z
  .object({
    hero: CessaoHeroBlockSchema,
    estrutura: CessaoEstruturaBlockSchema,
    galeria: CessaoGaleriaBlockSchema,
    faq: CessaoFaqBlockSchema,
    cta: CessaoCtaBlockSchema,
  })
  .strict();

export type CessaoPageBlocks = z.infer<typeof CessaoPageBlocksSchema>;
