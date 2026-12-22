import { z } from "zod";
import {
  BannerCtaSchema,
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SlugSchema,
} from "../common";

export const FundacaoAberturaBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(200),
    leadPrefix: z.string().trim().min(1).max(40),
    leadRest: z.string().trim().min(1).max(360),
    secondParagraph: z.string().trim().min(1).max(500),
    statement: z.string().trim().min(1).max(260),
    statementCite: z.string().trim().min(1).max(120),
  })
  .strict();

export const FounderCardSchema = z
  .object({
    id: SlugSchema,
    role: z.string().trim().min(1).max(40),
    name: z.string().trim().min(1).max(80),
    quote: z.string().trim().min(1).max(260),
    theme: z.enum(["yellow", "white", "black"]),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const FundacaoFundadoresBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(180),
    items: z.tuple([FounderCardSchema, FounderCardSchema, FounderCardSchema]),
  })
  .strict();

export const FundacaoCtaBlockSchema = BannerCtaSchema;

export const FundacaoPageBlocksSchema = z
  .object({
    abertura: FundacaoAberturaBlockSchema,
    fundadores: FundacaoFundadoresBlockSchema,
    cta: FundacaoCtaBlockSchema,
  })
  .strict();

export type FundacaoPageBlocks = z.infer<typeof FundacaoPageBlocksSchema>;
