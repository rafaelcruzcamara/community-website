import { z } from "zod";
import {
  EmailSchema,
  SafeContactHrefSchema,
  SafeHrefSchema,
  SafeHttpsUrlSchema,
} from "../common";

export const NAV_PAGE_KEYS = [
  "index",
  "fundacao",
  "caminho",
  "sobre",
  "eventos",
  "socio",
  "contato",
  "cessao",
  "hallel",
] as const;

export const NavPageKeySchema = z.enum(NAV_PAGE_KEYS);
export type NavPageKey = z.infer<typeof NavPageKeySchema>;

export const SocialLinkSchema = z
  .object({
    href: SafeHttpsUrlSchema,
    icon: z.string().trim().min(1).max(60),
    label: z.string().trim().min(1).max(40),
    className: z.string().trim().min(1).max(40),
  })
  .strict();

export const SiteContactSchema = z
  .object({
    whatsappNumber: z.string().trim().min(1).max(32),
    whatsappUrl: SafeHttpsUrlSchema,
    email: EmailSchema,
    addressTitle: z.string().trim().min(1).max(120),
    addressCity: z.string().trim().min(1).max(120),
    addressShortCity: z.string().trim().min(1).max(80),
    mapsUrl: SafeHttpsUrlSchema,
    mapsShortUrl: SafeHttpsUrlSchema,
  })
  .strict();

export const SiteGlobalBlockSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    shortName: z.string().trim().min(1).max(60),
    brandMark: z.string().trim().min(1).max(24),
    tagline: z.string().trim().min(1).max(220),
    motto: z.string().trim().min(1).max(120),
    defaultDescription: z.string().trim().min(1).max(320),
    defaultOgImage: SafeHrefSchema,
    favicon: SafeHrefSchema,
    contact: SiteContactSchema,
    socialLinks: z.array(SocialLinkSchema).min(1).max(8),
  })
  .strict();

export type SiteGlobalBlock = z.infer<typeof SiteGlobalBlockSchema>;

export const NavLinkItemSchema = z
  .object({
    type: z.literal("link"),
    key: NavPageKeySchema,
    label: z.string().trim().min(1).max(40),
    href: SafeHrefSchema,
  })
  .strict();

export const NavDropdownSubItemSchema = z
  .object({
    key: NavPageKeySchema.optional(),
    label: z.string().trim().min(1).max(60),
    description: z.string().max(140).optional(),
    href: SafeHrefSchema,
  })
  .strict();

export const NavDropdownItemSchema = z
  .object({
    type: z.literal("dropdown"),
    id: z.string().trim().min(1).max(40),
    label: z.string().trim().min(1).max(40),
    keys: z.array(NavPageKeySchema).min(1).max(6),
    items: z.array(NavDropdownSubItemSchema).min(1).max(6),
  })
  .strict();

export const NavItemSchema = z.discriminatedUnion("type", [
  NavLinkItemSchema,
  NavDropdownItemSchema,
]);

export const FooterLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    href: SafeContactHrefSchema,
    external: z.boolean().optional(),
    icon: z.string().trim().min(1).max(60).optional(),
  })
  .strict();

export const FooterColumnSchema = z
  .object({
    title: z.string().trim().min(1).max(60),
    links: z.array(FooterLinkSchema).min(1).max(8),
  })
  .strict();

export const SiteNavigationBlockSchema = z
  .object({
    headerNavLeft: z.array(NavItemSchema).min(1).max(6),
    headerNavRight: z.array(NavLinkItemSchema).min(1).max(4),
    headerCta: z
      .object({
        key: NavPageKeySchema,
        label: z.string().trim().min(1).max(40),
        href: SafeHrefSchema,
      })
      .strict(),
    footerColumns: z.tuple([
      FooterColumnSchema,
      FooterColumnSchema,
      FooterColumnSchema,
    ]),
  })
  .strict();

export type SiteNavigationBlock = z.infer<typeof SiteNavigationBlockSchema>;

export const SitePageBlocksSchema = z
  .object({
    global: SiteGlobalBlockSchema,
    navigation: SiteNavigationBlockSchema,
  })
  .strict();

export type SitePageBlocks = z.infer<typeof SitePageBlocksSchema>;
