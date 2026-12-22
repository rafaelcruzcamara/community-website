import { z } from "zod";

export const PAGE_KEYS = [
  "site",
  "home",
  "sobre",
  "fundacao",
  "caminho",
  "hallel",
  "cessao",
  "socio",
  "contato",
  "eventos",
] as const;

export const PageKeySchema = z.enum(PAGE_KEYS);
export type PageKey = z.infer<typeof PageKeySchema>;

export const UuidSchema = z.uuid("Identificador UUID inválido.");

export const SlugSchema = z
  .string()
  .trim()
  .min(2, "O slug deve ter pelo menos 2 caracteres.")
  .max(120, "O slug deve ter no máximo 120 caracteres.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use apenas letras minúsculas, números e hífens.",
  );

export const IsoDateTimeSchema = z.iso.datetime({
  offset: true,
  error:
    "Use data/hora ISO 8601 com fuso horário explícito (Z ou ±HH:MM).",
});

export const CivilDateSchema = z.iso.date(
  "Use data no formato YYYY-MM-DD.",
);

export const EventDateValueSchema = z.union([
  IsoDateTimeSchema,
  CivilDateSchema,
]);

export function parseComparableTimestamp(
  value: string,
  bound?: "start" | "end",
): number {
  if (value.length === 10) {
    if (bound === "start") return Date.parse(`${value}T00:00:00-04:00`);
    if (bound === "end") return Date.parse(`${value}T23:59:59-04:00`);
    return Date.parse(`${value}T12:00:00Z`);
  }
  return Date.parse(value);
}

export function validateDateRange(
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  ctx: z.RefinementCtx,
  endField: string,
  message: string,
): void {
  if (!startsAt || !endsAt) return;
  const startMs = parseComparableTimestamp(startsAt, "start");
  const endMs = parseComparableTimestamp(endsAt, "end");
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return;
  if (endMs < startMs) {
    ctx.addIssue({
      code: "custom",
      path: [endField],
      message,
    });
  }
}

const UNSAFE_URL_CHARS_RE = /[\u0000-\u001f\u007f\s\\]/;

function hasUnsafeUrlChars(value: string): boolean {
  return UNSAFE_URL_CHARS_RE.test(value);
}

function isSafeHttpsUrl(value: string): boolean {
  if (hasUnsafeUrlChars(value)) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.length > 0 &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

function isSafeRelativePath(value: string): boolean {
  if (hasUnsafeUrlChars(value)) return false;
  return value.startsWith("/") && !value.startsWith("//");
}

export const SafeHttpsUrlSchema = z
  .string()
  .min(1, "Informe uma URL.")
  .max(500, "A URL deve ter no máximo 500 caracteres.")
  .refine(
    isSafeHttpsUrl,
    "Use uma URL externa válida começando com https://.",
  );

export const SafeHrefSchema = z
  .string()
  .min(1, "Informe um link.")
  .max(500, "O link deve ter no máximo 500 caracteres.")
  .refine(
    (value) => isSafeRelativePath(value) || isSafeHttpsUrl(value),
    "Use https:// ou caminho relativo começando com / (sem //, javascript: ou data:).",
  );

const PERCENT_TOKEN_RE = /^(?:100(?:\.0{1,2})?|\d{1,2}(?:\.\d{1,2})?)%$/;
const OBJECT_POS_X_KEYWORDS = new Set(["left", "center", "right"]);
const OBJECT_POS_Y_KEYWORDS = new Set(["top", "center", "bottom"]);

function isValidObjectPosition(value: string): boolean {
  if (value === "center") return true;
  const parts = value.split(" ");
  if (parts.length !== 2) return false;
  const [x, y] = parts;
  if (!x || !y) return false;
  const validX = OBJECT_POS_X_KEYWORDS.has(x) || PERCENT_TOKEN_RE.test(x);
  const validY = OBJECT_POS_Y_KEYWORDS.has(y) || PERCENT_TOKEN_RE.test(y);
  return validX && validY;
}

export const ObjectPositionSchema = z
  .string()
  .min(1, "Informe o ponto focal.")
  .max(32, "Ponto focal inválido.")
  .refine(
    isValidObjectPosition,
    "Use 'center' ou dois valores válidos (ex.: 'center 24%' ou '50% 50%').",
  );

export type ObjectPosition = z.infer<typeof ObjectPositionSchema>;

export const EmailSchema = z
  .email("E-mail inválido.")
  .max(160, "O e-mail deve ter no máximo 160 caracteres.");

export const SafeMailtoHrefSchema = z
  .string()
  .min(8, "Informe um link mailto: válido.")
  .max(180, "O link mailto: deve ter no máximo 180 caracteres.")
  .refine((value) => {
    if (hasUnsafeUrlChars(value) || value.includes("?") || value.includes("&")) {
      return false;
    }
    if (!value.startsWith("mailto:")) return false;
    const address = value.slice("mailto:".length);
    return EmailSchema.safeParse(address).success;
  }, "Use um link mailto: contendo apenas um e-mail válido.");

export const SafeContactHrefSchema = z.union([
  SafeHrefSchema,
  SafeMailtoHrefSchema,
]);

export const SafeAnchorHrefSchema = z.union([
  SafeHrefSchema,
  z
    .string()
    .regex(
      /^#[a-zA-Z0-9_-]{1,64}$/,
      "Use uma âncora válida (ex.: #galeria).",
    ),
]);

const YOUTUBE_EMBED_PATH_RE = /^\/embed\/[a-zA-Z0-9_-]{6,32}$/;

export const SafeYouTubeEmbedUrlSchema = SafeHttpsUrlSchema.refine((value) => {
  try {
    const url = new URL(value);
    return (
      url.hostname === "www.youtube-nocookie.com" &&
      url.port === "" &&
      YOUTUBE_EMBED_PATH_RE.test(url.pathname)
    );
  } catch {
    return false;
  }
}, "Use uma URL de incorporação válida em https://www.youtube-nocookie.com/embed/...");

const RAW_HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/;

export function hasRawHtmlTag(value: string): boolean {
  return RAW_HTML_TAG_RE.test(value);
}

export const PublicMediaRefSchema = z
  .object({
    src: SafeHrefSchema,
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  })
  .strict();

export type PublicMediaRef = z.infer<typeof PublicMediaRefSchema>;

export const ACTION_LINK_VARIANTS = [
  "yellow",
  "dark",
  "light",
  "outline",
  "outline-yellow",
  "outline-white",
  "ghost",
] as const;

export const ActionLinkVariantSchema = z.enum(ACTION_LINK_VARIANTS);
export type ActionLinkVariant = z.infer<typeof ActionLinkVariantSchema>;

export const ActionLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(60),
    href: SafeHrefSchema,
    external: z.boolean().optional(),
    variant: ActionLinkVariantSchema.optional(),
    icon: z.string().trim().min(1).max(60).optional(),
    iconPosition: z.enum(["left", "right"]).optional(),
    ariaLabel: z.string().trim().min(1).max(160).optional(),
  })
  .strict();

export type ActionLink = z.infer<typeof ActionLinkSchema>;

export const StatItemSchema = z
  .object({
    value: z.string().trim().min(1).max(20),
    numericTarget: z.number().finite().nonnegative().optional(),
    suffix: z.string().max(12).optional(),
    label: z.string().trim().min(1).max(60),
    description: z.string().max(180).optional(),
  })
  .strict();

export type StatItem = z.infer<typeof StatItemSchema>;

export const BannerCtaSchema = z
  .object({
    id: SlugSchema,
    href: SafeHrefSchema.optional(),
    badge: z.string().max(40),
    title: z.string().trim().max(100),
    highlight: z.string().max(60).optional(),
    description: z.string().trim().min(1).max(320),
    image: PublicMediaRefSchema,
    alt: z.string().trim().min(1).max(220),
    objectPosition: ObjectPositionSchema.optional(),
    cta: ActionLinkSchema,
    secondaryCta: ActionLinkSchema.optional(),
  })
  .strict();

export type BannerCta = z.infer<typeof BannerCtaSchema>;
