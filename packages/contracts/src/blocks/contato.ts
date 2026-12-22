import { z } from "zod";
import {
  ActionLinkVariantSchema,
  BannerCtaSchema,
  ObjectPositionSchema,
  PublicMediaRefSchema,
  SafeContactHrefSchema,
  SlugSchema,
} from "../common";

export const ContatoHeroBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    subtitle: z.string().trim().min(1).max(220),
  })
  .strict();

export const ContactChannelSchema = z
  .object({
    id: SlugSchema,
    label: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(80),
    lines: z.array(z.string().trim().min(1).max(160)).min(1).max(4),
    description: z.string().max(260).optional(),
    icon: z.string().trim().min(1).max(60),
    actionLabel: z.string().trim().min(1).max(60),
    href: SafeContactHrefSchema,
    external: z.boolean().optional(),
    kind: z.enum(["link-card", "location-card"]),
    variant: ActionLinkVariantSchema.optional(),
    actionIcon: z.string().trim().min(1).max(60).optional(),
  })
  .strict();

export const ContatoCanaisBlockSchema = z
  .object({
    items: z.tuple([
      ContactChannelSchema,
      ContactChannelSchema,
      ContactChannelSchema,
    ]),
  })
  .strict();

export const ContatoBoasVindasBlockSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    subtitle: z.string().max(160),
    description: z.string().trim().min(1).max(500),
    image: PublicMediaRefSchema,
    imageAlt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
  })
  .strict();

export const ContatoCtaBlockSchema = BannerCtaSchema;

export const ContatoPageBlocksSchema = z
  .object({
    hero: ContatoHeroBlockSchema,
    canais: ContatoCanaisBlockSchema,
    boas_vindas: ContatoBoasVindasBlockSchema,
    cta: ContatoCtaBlockSchema,
  })
  .strict();

export type ContatoPageBlocks = z.infer<typeof ContatoPageBlocksSchema>;
