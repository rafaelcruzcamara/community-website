import { z } from "zod";
import {
  IsoDateTimeSchema,
  ObjectPositionSchema,
  SafeHrefSchema,
  SlugSchema,
  UuidSchema,
  validateDateRange,
} from "./common";
import { PublicMediaRefSchema } from "./media";

export const AD_FORMATS = [
  "leaderboard",
  "wide",
  "portrait",
  "rect",
  "square",
] as const;

export const AD_PAGE_KEYS = ["home", "sobre", "eventos", "global"] as const;

export const KNOWN_AD_SLOT_IDS = [
  "ad-leaderboard-retiros",
  "ad-portrait-semana-jovem",
  "ad-frentes-hallel",
  "ad-closing-www",
] as const;

export const AdFormatSchema = z.enum(AD_FORMATS);
export const AdPageKeySchema = z.enum(AD_PAGE_KEYS);
export const AdSlotIdSchema = SlugSchema;

export type AdFormat = z.infer<typeof AdFormatSchema>;
export type AdPageKey = z.infer<typeof AdPageKeySchema>;

const AD_DATE_RANGE_MESSAGE =
  "A data final do anúncio não pode ser anterior à data inicial.";

export const AdSlotSchema = z
  .object({
    id: AdSlotIdSchema,
    pageKey: AdPageKeySchema,
    label: z.string().trim().min(1).max(120),
    format: AdFormatSchema,
    isVisible: z.boolean(),
    mediaId: UuidSchema,
    media: PublicMediaRefSchema.optional(),
    alt: z.string().trim().min(1).max(220),
    ariaLabel: z.string().trim().min(1).max(220),
    href: SafeHrefSchema,
    external: z.boolean().default(false),
    objectPosition: ObjectPositionSchema.default("center center"),
    startsAt: IsoDateTimeSchema.nullable().default(null),
    endsAt: IsoDateTimeSchema.nullable().default(null),
    hasUnpublishedChanges: z.boolean().optional(),
    updatedAt: IsoDateTimeSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    validateDateRange(
      data.startsAt,
      data.endsAt,
      ctx,
      "endsAt",
      AD_DATE_RANGE_MESSAGE,
    );
  });

export type AdSlot = z.infer<typeof AdSlotSchema>;

export const UpdateAdSlotInputSchema = z
  .object({
    isVisible: z.boolean(),
    mediaId: UuidSchema,
    alt: z.string().trim().min(1).max(220),
    ariaLabel: z.string().trim().min(1).max(220),
    href: SafeHrefSchema,
    external: z.boolean(),
    objectPosition: ObjectPositionSchema,
    startsAt: IsoDateTimeSchema.nullable(),
    endsAt: IsoDateTimeSchema.nullable(),
  })
  .strict()
  .superRefine((data, ctx) => {
    validateDateRange(
      data.startsAt,
      data.endsAt,
      ctx,
      "endsAt",
      AD_DATE_RANGE_MESSAGE,
    );
  });

export type UpdateAdSlotInput = z.infer<typeof UpdateAdSlotInputSchema>;

export const PublicAdSlotSchema = z
  .object({
    id: AdSlotIdSchema,
    format: AdFormatSchema,
    visible: z.boolean(),
    media: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    ariaLabel: z.string().trim().min(1).max(220),
    href: SafeHrefSchema,
    external: z.boolean(),
    objectPosition: ObjectPositionSchema,
  })
  .strict();

export type PublicAdSlot = z.infer<typeof PublicAdSlotSchema>;
