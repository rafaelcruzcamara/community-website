import { z } from "zod";

const PostgresUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) =>
      value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "Deve começar com postgres:// ou postgresql://",
  );

const HttpOrHttpsUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Deve ser uma URL http:// ou https:// válida");

const HttpsUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Deve ser uma URL https:// válida");

export const DatabaseEnvSchema = z.object({
  DATABASE_URL: PostgresUrlSchema,
});

export type DatabaseEnv = z.infer<typeof DatabaseEnvSchema>;

export const AuthEnvSchema = z.object({
  DATABASE_URL: PostgresUrlSchema,
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: HttpOrHttpsUrlSchema,
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
  OWNER_BOOTSTRAP_EMAIL: z.email().optional(),
});

export type AuthEnv = z.infer<typeof AuthEnvSchema>;

export const R2EnvSchema = z.object({
  R2_ACCOUNT_ID: z.string().trim().min(1),
  R2_ACCESS_KEY_ID: z.string().trim().min(1),
  R2_SECRET_ACCESS_KEY: z.string().trim().min(1),
  R2_BUCKET_NAME: z.string().trim().min(1),
  R2_PUBLIC_BASE_URL: HttpsUrlSchema,
});

export type R2Env = z.infer<typeof R2EnvSchema>;

export const CloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1),
  CLOUDINARY_API_KEY: z.string().trim().min(1),
  CLOUDINARY_API_SECRET: z.string().trim().min(1),
  CLOUDINARY_FOLDER_PREFIX: z.string().trim().min(1).default("missao-servos"),
});

export type CloudinaryEnv = z.infer<typeof CloudinaryEnvSchema>;

export const PublishEnvSchema = z.object({
  SITE_DEPLOY_HOOK_URL: HttpsUrlSchema,
});

export type PublishEnv = z.infer<typeof PublishEnvSchema>;

export const CronEnvSchema = z.object({
  CRON_SECRET: z.string().min(32),
});

export type CronEnv = z.infer<typeof CronEnvSchema>;

export const UpstashEnvSchema = z.object({
  UPSTASH_REDIS_REST_URL: HttpsUrlSchema,
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1),
});

export type UpstashEnv = z.infer<typeof UpstashEnvSchema>;

export const ServerEnvSchema = z.object({
  DATABASE_URL: PostgresUrlSchema,
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: HttpOrHttpsUrlSchema,
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().trim().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().trim().min(1).optional(),
  CLOUDINARY_FOLDER_PREFIX: z.string().trim().min(1).default("missao-servos"),
  R2_ACCOUNT_ID: z.string().trim().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().trim().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().trim().min(1).optional(),
  R2_BUCKET_NAME: z.string().trim().min(1).optional(),
  R2_PUBLIC_BASE_URL: HttpsUrlSchema.optional(),
  SITE_DEPLOY_HOOK_URL: HttpsUrlSchema,
  SITE_PUBLIC_URL: HttpOrHttpsUrlSchema.optional(),
  CRON_SECRET: z.string().min(32),
  UPSTASH_REDIS_REST_URL: HttpsUrlSchema,
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1),
  RESEND_API_KEY: z.string().trim().min(1),
  EMAIL_FROM: z.string().trim().min(3),
  OWNER_BOOTSTRAP_EMAIL: z.email(),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export class EnvValidationError extends Error {
  constructor(
    public readonly scope: string,
    public readonly invalidKeys: readonly string[],
  ) {
    super(
      `Variáveis de ambiente inválidas ou ausentes (${scope}): ${invalidKeys.join(", ")}.`,
    );
    this.name = "EnvValidationError";
  }
}

function parseEnv<T extends z.ZodType>(
  scope: string,
  schema: T,
  rawEnv: Record<string, string | undefined>,
): z.infer<T> {
  const normalized: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(rawEnv)) {
    normalized[key] = value === "" ? undefined : value;
  }

  const result = schema.safeParse(normalized);
  if (!result.success) {
    // Expõe somente os nomes das variáveis — nunca os valores ou segredos.
    const invalidKeys = Array.from(
      new Set(
        result.error.issues.map((issue) =>
          issue.path.length > 0 ? String(issue.path[0]) : "UNKNOWN",
        ),
      ),
    );
    throw new EnvValidationError(scope, invalidKeys);
  }
  return result.data;
}

export function parseDatabaseEnv(
  rawEnv: Record<string, string | undefined>,
): DatabaseEnv {
  return parseEnv("database", DatabaseEnvSchema, rawEnv);
}

export function parseAuthEnv(
  rawEnv: Record<string, string | undefined>,
): AuthEnv {
  const parsed = parseEnv("auth", AuthEnvSchema, rawEnv);
  const isProd = rawEnv.NODE_ENV === "production" || rawEnv.VERCEL === "1";
  if (isProd) {
    const url = new URL(parsed.BETTER_AUTH_URL);
    const isLocalHost =
      url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !isLocalHost) {
      throw new EnvValidationError("auth", ["BETTER_AUTH_URL"]);
    }
  }
  return parsed;
}

export function parseR2Env(
  rawEnv: Record<string, string | undefined>,
): R2Env {
  return parseEnv("r2", R2EnvSchema, rawEnv);
}

export function parseCloudinaryEnv(
  rawEnv: Record<string, string | undefined>,
): CloudinaryEnv {
  return parseEnv("cloudinary", CloudinaryEnvSchema, rawEnv);
}

export function parsePublishEnv(
  rawEnv: Record<string, string | undefined>,
): PublishEnv {
  return parseEnv("publish", PublishEnvSchema, rawEnv);
}

export function parseCronEnv(
  rawEnv: Record<string, string | undefined>,
): CronEnv {
  return parseEnv("cron", CronEnvSchema, rawEnv);
}

export function parseUpstashEnv(
  rawEnv: Record<string, string | undefined>,
): UpstashEnv {
  return parseEnv("upstash", UpstashEnvSchema, rawEnv);
}

export function parseServerEnv(
  rawEnv: Record<string, string | undefined>,
): ServerEnv {
  return parseEnv("server", ServerEnvSchema, rawEnv);
}

let cachedDatabaseEnv: DatabaseEnv | undefined;
let cachedAuthEnv: AuthEnv | undefined;
let cachedR2Env: R2Env | undefined;
let cachedCloudinaryEnv: CloudinaryEnv | undefined;
let cachedPublishEnv: PublishEnv | undefined;
let cachedCronEnv: CronEnv | undefined;
let cachedServerEnv: ServerEnv | undefined;

export function getDatabaseEnv(): DatabaseEnv {
  cachedDatabaseEnv ??= parseDatabaseEnv(process.env);
  return cachedDatabaseEnv;
}

export function getAuthEnv(): AuthEnv {
  cachedAuthEnv ??= parseAuthEnv(process.env);
  return cachedAuthEnv;
}

export function getR2Env(): R2Env {
  cachedR2Env ??= parseR2Env(process.env);
  return cachedR2Env;
}

export function getOptionalR2Env(): R2Env | null {
  const keys = [
    process.env.R2_ACCOUNT_ID,
    process.env.R2_ACCESS_KEY_ID,
    process.env.R2_SECRET_ACCESS_KEY,
    process.env.R2_BUCKET_NAME,
    process.env.R2_PUBLIC_BASE_URL,
  ].map((v) => v?.trim() ?? "");
  if (keys.every((v) => !v)) return null;
  return parseR2Env(process.env);
}

export function getCloudinaryEnv(): CloudinaryEnv {
  cachedCloudinaryEnv ??= parseCloudinaryEnv(process.env);
  return cachedCloudinaryEnv;
}

export function getOptionalCloudinaryEnv(): CloudinaryEnv | null {
  const keys = [
    process.env.CLOUDINARY_CLOUD_NAME,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_API_SECRET,
  ].map((v) => v?.trim() ?? "");
  if (keys.every((v) => !v)) return null;
  return parseCloudinaryEnv(process.env);
}

export function getPublishEnv(): PublishEnv {
  cachedPublishEnv ??= parsePublishEnv(process.env);
  return cachedPublishEnv;
}

export function getOptionalSitePublicUrl(
  rawEnv: Record<string, string | undefined> = process.env,
): string | null {
  const raw = rawEnv.SITE_PUBLIC_URL?.trim() ?? "";
  if (!raw) return null;
  const parsed = HttpOrHttpsUrlSchema.safeParse(raw);
  if (!parsed.success) {
    console.warn(
      JSON.stringify({
        event: "env.optional_invalid",
        key: "SITE_PUBLIC_URL",
      }),
    );
    return null;
  }
  return new URL(parsed.data).origin;
}

export function getCronEnv(): CronEnv {
  cachedCronEnv ??= parseCronEnv(process.env);
  return cachedCronEnv;
}

export function getOptionalUpstashEnv(): UpstashEnv | null {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim() ?? "";
  const rawToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ?? "";
  if (!rawUrl && !rawToken) return null;
  return parseUpstashEnv(process.env);
}

export function getServerEnv(): ServerEnv {
  cachedServerEnv ??= parseServerEnv(process.env);
  return cachedServerEnv;
}
