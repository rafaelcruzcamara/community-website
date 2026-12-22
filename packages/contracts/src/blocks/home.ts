import { z } from "zod";
import {
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SafeHrefSchema,
  SafeHttpsUrlSchema,
  SlugSchema,
  StatItemSchema,
} from "../common";

export const CarouselSlideSchema = z
  .object({
    id: SlugSchema,
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    href: SafeHrefSchema.optional(),
    external: z.boolean().optional(),
  })
  .strict();

export const HomeCarouselBlockSchema = z
  .object({
    slides: z.array(CarouselSlideSchema).min(1).max(8),
  })
  .strict();

export const ShowcaseCardSlideSchema = z
  .object({
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const ShowcaseCardSchema = z
  .object({
    id: SlugSchema,
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().max(40),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    slides: z.array(ShowcaseCardSlideSchema).min(1).max(8).optional(),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
    ariaLabel: z.string().trim().min(1).max(160).optional(),
  })
  .strict();

export const HomeHeroShowcaseBlockSchema = z
  .object({
    mainCard: ShowcaseCardSchema,
    stackedCards: z.tuple([ShowcaseCardSchema, ShowcaseCardSchema]),
  })
  .strict();

export const JournalArticleSchema = z
  .object({
    id: SlugSchema,
    title: z.string().trim().min(1).max(140),
    meta: z.string().max(60).optional(),
    summary: z.string().max(360).optional(),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
  })
  .strict();

export const HomeFrentesBlockSchema = z
  .object({
    sectionTitle: z.string().trim().min(1).max(80),
    leadArticle: JournalArticleSchema,
    articles: z.tuple([JournalArticleSchema, JournalArticleSchema]),
  })
  .strict();

export const NewsBulletSchema = z
  .object({
    id: SlugSchema,
    title: z.string().trim().min(1).max(42),
    tag: z.string().trim().min(1).max(30),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
  })
  .strict();

export const HomeBoletimBlockSchema = z
  .object({
    sectionTitle: z.string().trim().min(1).max(60),
    items: z.array(NewsBulletSchema).min(1).max(6),
  })
  .strict();

export const ScheduleItemSchema = z
  .object({
    id: SlugSchema,
    when: z.string().max(40),
    title: z.string().trim().min(1).max(60),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
  })
  .strict();

export const HomeProgramacaoBlockSchema = z
  .object({
    sectionTitle: z.string().trim().min(1).max(60),
    items: z.array(ScheduleItemSchema).min(1).max(6),
  })
  .strict();

export const HomeDigitalBlockSchema = z
  .object({
    sectionTitle: z.string().trim().min(1).max(80).optional(),
    leadArticle: JournalArticleSchema,
    stats: z.tuple([StatItemSchema, StatItemSchema, StatItemSchema]),
    channels: z
      .object({
        youtubeHref: SafeHttpsUrlSchema,
        youtubeLabel: z.string().trim().min(1).max(60),
        facebookHref: SafeHttpsUrlSchema,
        facebookLabel: z.string().trim().min(1).max(60),
      })
      .strict(),
  })
  .strict();

export const LiveVideoCardSchema = z
  .object({
    id: SlugSchema,
    title: z.string().trim().min(1).max(80),
    meta: z.string().trim().min(1).max(80),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
  })
  .strict();

export const HomeLivesBlockSchema = z
  .object({
    sectionTitle: z.string().trim().min(1).max(80).optional(),
    cards: z.tuple([
      LiveVideoCardSchema,
      LiveVideoCardSchema,
      LiveVideoCardSchema,
    ]),
  })
  .strict();

export const HomeCarismaBlockSchema = z
  .object({
    sectionTitle: z.string().trim().min(1).max(80),
    sectionLinkLabel: z.string().trim().min(1).max(60).optional(),
    sectionLinkHref: SafeHrefSchema.optional(),
    cards: z.tuple([
      ShowcaseCardSchema,
      ShowcaseCardSchema,
      ShowcaseCardSchema,
    ]),
  })
  .strict();

export const HomeSustenteBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    text: z.string().trim().min(1).max(360),
    note: z.string().max(260),
    image: PublicMediaRefSchema,
    imageAlt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    cta: z
      .object({
        label: z.string().trim().min(1).max(60),
        href: SafeHrefSchema,
        external: z.boolean().optional(),
      })
      .strict(),
  })
  .strict();

export const HomeCitacaoBlockSchema = z
  .object({
    opening: z.string().trim().min(1).max(260),
    middle: z.string().max(260),
    highlight: z.string().trim().min(1).max(120),
    closing: z.string().max(320),
    cite: z.string().trim().min(1).max(120),
  })
  .strict();

export const HomePageBlocksSchema = z
  .object({
    carousel: HomeCarouselBlockSchema,
    hero_showcase: HomeHeroShowcaseBlockSchema,
    frentes: HomeFrentesBlockSchema,
    boletim: HomeBoletimBlockSchema,
    programacao: HomeProgramacaoBlockSchema,
    digital: HomeDigitalBlockSchema,
    lives: HomeLivesBlockSchema,
    carisma: HomeCarismaBlockSchema,
    sustente: HomeSustenteBlockSchema,
    citacao: HomeCitacaoBlockSchema,
  })
  .strict();

export type HomePageBlocks = z.infer<typeof HomePageBlocksSchema>;
