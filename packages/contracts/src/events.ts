import { z } from "zod";
import {
  CivilDateSchema,
  EventDateValueSchema,
  ObjectPositionSchema,
  SafeHrefSchema,
  SafeHttpsUrlSchema,
  SlugSchema,
  UuidSchema,
  validateDateRange,
} from "./common";
import { PublicMediaRefSchema } from "./media";

export const EVENT_STATUSES = ["draft", "published", "archived"] as const;

export const EventStatusSchema = z.enum(EVENT_STATUSES);
export type EventStatus = z.infer<typeof EventStatusSchema>;

export const OptionalSafeHrefSchema = z.union([z.literal(""), SafeHrefSchema]);
export const OptionalSafeHttpsUrlSchema = z.union([
  z.literal(""),
  SafeHttpsUrlSchema,
]);
export const OptionalCivilDateSchema = z.union([
  z.literal(""),
  CivilDateSchema,
]);
export const OptionalEventDateValueSchema = z.union([
  z.literal(""),
  EventDateValueSchema,
]);

export const EventLocationSchema = z
  .object({
    name: z.string().max(160),
    address: z.string().max(300),
    city: z.string().max(100),
    state: z.string().max(10),
    maps: OptionalSafeHttpsUrlSchema,
  })
  .strict();

export type EventLocation = z.infer<typeof EventLocationSchema>;

const EventTitleSchema = z.string().trim().max(160).refine(
  value => !value || value.length >= 3,
  "Use pelo menos 3 caracteres ou deixe o nome vazio.",
);

export const EventSchema = z
  .object({
    id: z.string().trim().min(1).max(120),
    slug: SlugSchema,
    title: EventTitleSchema.default(""),
    summary: z.string().max(400),
    cover: OptionalSafeHrefSchema,
    coverMedia: PublicMediaRefSchema.optional(),
    coverObjectPosition: ObjectPositionSchema.optional(),
    description: z.string().max(5000),
    schedule: z.string().max(4000),
    importantInfo: z.string().max(2000),
    location: EventLocationSchema,
    startDate: OptionalCivilDateSchema,
    endDate: OptionalCivilDateSchema,
    startsAt: OptionalEventDateValueSchema,
    endsAt: OptionalEventDateValueSchema,
    displayStartsAt: OptionalEventDateValueSchema,
    displayEndsAt: OptionalEventDateValueSchema,
    registrationUrl: OptionalSafeHrefSchema,
    registrationStarts: OptionalCivilDateSchema,
    registrationEnds: OptionalCivilDateSchema,
    registrationStartsAt: OptionalEventDateValueSchema,
    registrationEndsAt: OptionalEventDateValueSchema,
    status: EventStatusSchema,
    featured: z.boolean(),
    fixed: z.boolean(),
    sortOrder: z.number().int().optional(),
    label: z.string().max(60).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    validateDateRange(
      data.startsAt,
      data.endsAt,
      ctx,
      "endsAt",
      "A data de término do evento não pode ser anterior ao início.",
    );
    validateDateRange(
      data.startDate,
      data.endDate,
      ctx,
      "endDate",
      "A data de término do evento não pode ser anterior ao início.",
    );
    validateDateRange(
      data.displayStartsAt,
      data.displayEndsAt,
      ctx,
      "displayEndsAt",
      "O fim da exibição no site não pode ser anterior ao início.",
    );
    validateDateRange(
      data.registrationStartsAt,
      data.registrationEndsAt,
      ctx,
      "registrationEndsAt",
      "O encerramento das inscrições não pode ser anterior à abertura.",
    );
    validateDateRange(
      data.registrationStarts,
      data.registrationEnds,
      ctx,
      "registrationEnds",
      "O encerramento das inscrições não pode ser anterior à abertura.",
    );
  });

export type EventContract = z.infer<typeof EventSchema>;

interface EventAdminDateRanges {
  startsAt?: string | null;
  endsAt?: string | null;
  displayStartsAt?: string | null;
  displayEndsAt?: string | null;
  registrationStartsAt?: string | null;
  registrationEndsAt?: string | null;
}

function validateEventAdminDateRanges(
  data: EventAdminDateRanges,
  ctx: z.RefinementCtx,
): void {
  validateDateRange(
    data.startsAt,
    data.endsAt,
    ctx,
    "endsAt",
    "A data de término do evento não pode ser anterior ao início.",
  );
  validateDateRange(
    data.displayStartsAt,
    data.displayEndsAt,
    ctx,
    "displayEndsAt",
    "O fim da exibição no site não pode ser anterior ao início.",
  );
  validateDateRange(
    data.registrationStartsAt,
    data.registrationEndsAt,
    ctx,
    "registrationEndsAt",
    "O encerramento das inscrições não pode ser anterior à abertura.",
  );
}

const eventAdminInputBase = z.object({
  slug: SlugSchema,
  title: EventTitleSchema,
  summary: z.string().max(400),
  description: z.string().max(5000),
  schedule: z.string().max(4000),
  importantInfo: z.string().max(2000),
  categoryLabel: z.string().trim().min(1).max(60).nullable(),
  coverMediaId: UuidSchema.nullable(),
  coverObjectPosition: ObjectPositionSchema,
  venueName: z.string().max(160),
  address: z.string().max(300),
  city: z.string().max(100),
  state: z.string().max(10),
  mapsUrl: SafeHttpsUrlSchema.nullable(),
  startsAt: EventDateValueSchema.nullable(),
  endsAt: EventDateValueSchema.nullable(),
  displayStartsAt: EventDateValueSchema.nullable(),
  displayEndsAt: EventDateValueSchema.nullable(),
  registrationUrl: SafeHrefSchema.nullable(),
  registrationStartsAt: EventDateValueSchema.nullable(),
  registrationEndsAt: EventDateValueSchema.nullable(),
  status: EventStatusSchema,
  isFeatured: z.boolean(),
  isFixed: z.boolean(),
  sortOrder: z.number().int().min(-10000).max(10000),
});

export const CreateEventInputSchema = z
  .object({
    slug: SlugSchema,
    title: EventTitleSchema.default(""),
    summary: z.string().max(400).default(""),
    description: z.string().max(5000).default(""),
    schedule: z.string().max(4000).default(""),
    importantInfo: z.string().max(2000).default(""),
    categoryLabel: z.string().trim().min(1).max(60).nullable().default(null),
    coverMediaId: UuidSchema.nullable().default(null),
    coverObjectPosition: ObjectPositionSchema.default("center center"),
    venueName: z.string().max(160).default(""),
    address: z.string().max(300).default(""),
    city: z.string().max(100).default(""),
    state: z.string().max(10).default(""),
    mapsUrl: SafeHttpsUrlSchema.nullable().default(null),
    startsAt: EventDateValueSchema.nullable().default(null),
    endsAt: EventDateValueSchema.nullable().default(null),
    displayStartsAt: EventDateValueSchema.nullable().default(null),
    displayEndsAt: EventDateValueSchema.nullable().default(null),
    registrationUrl: SafeHrefSchema.nullable().default(null),
    registrationStartsAt: EventDateValueSchema.nullable().default(null),
    registrationEndsAt: EventDateValueSchema.nullable().default(null),
    status: EventStatusSchema.default("draft"),
    isFeatured: z.boolean().default(false),
    isFixed: z.boolean().default(false),
    sortOrder: z.number().int().min(-10000).max(10000).default(0),
  })
  .strict()
  .superRefine(validateEventAdminDateRanges);

export type CreateEventInput = z.infer<typeof CreateEventInputSchema>;

export const UpdateEventInputSchema = eventAdminInputBase
  .partial()
  .strict()
  .superRefine(validateEventAdminDateRanges);

export type UpdateEventInput = z.infer<typeof UpdateEventInputSchema>;
