import crypto from "node:crypto";
import { AppApiError } from "./api-error";
import { getOptionalUpstashEnv, type UpstashEnv } from "./env";

export const RATE_LIMIT_POLICIES = {
  login: { limit: 10, windowSeconds: 900 },
  loginEmail: { limit: 10, windowSeconds: 900 },
  loginPair: { limit: 5, windowSeconds: 900 },
  invitationPreview: { limit: 30, windowSeconds: 600 },
  invitationAccept: { limit: 10, windowSeconds: 900 },
  mediaPresign: { limit: 30, windowSeconds: 600 },
  mediaConfirm: { limit: 60, windowSeconds: 600 },
  publish: { limit: 10, windowSeconds: 600 },
  publicRead: { limit: 120, windowSeconds: 60 },
} as const;

export type RateLimitPolicyName = keyof typeof RATE_LIMIT_POLICIES;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetSeconds: number;
}

const MAX_MEMORY_BUCKETS = 5_000;
const memoryStore = new Map<string, { count: number; resetAtMs: number }>();

export function resetInMemoryRateLimitStore(): void {
  memoryStore.clear();
}

export function extractClientIp(headers: Headers): string {
  const vercelForwarded = headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "unknown";
}

export function hashRateLimitKey(
  policy: RateLimitPolicyName,
  subject: string,
): string {
  const digest = crypto
    .createHash("sha256")
    .update(subject)
    .digest("hex")
    .slice(0, 32);
  return `rl:${policy}:${digest}`;
}

function pruneMemoryStore(nowMs: number): void {
  if (memoryStore.size < MAX_MEMORY_BUCKETS) return;
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.resetAtMs <= nowMs) {
      memoryStore.delete(key);
    }
  }
  if (memoryStore.size >= MAX_MEMORY_BUCKETS) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey) memoryStore.delete(oldestKey);
  }
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  nowMs: number,
): RateLimitResult {
  const windowMs = windowSeconds * 1000;
  const existing = memoryStore.get(key);

  if (!existing || existing.resetAtMs <= nowMs) {
    pruneMemoryStore(nowMs);
    memoryStore.set(key, { count: 1, resetAtMs: nowMs + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetSeconds: windowSeconds,
    };
  }

  existing.count += 1;
  const resetSeconds = Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetSeconds,
  };
}

async function checkUpstashRateLimit(
  upstash: UpstashEnv,
  key: string,
  limit: number,
  windowSeconds: number,
  fetchImpl: typeof fetch,
): Promise<RateLimitResult> {
  const baseUrl = upstash.UPSTASH_REDIS_REST_URL.replace(/\/+$/, "");
  const headers = {
    Authorization: `Bearer ${upstash.UPSTASH_REDIS_REST_TOKEN}`,
    "Content-Type": "application/json",
  };

  const response = await fetchImpl(`${baseUrl}/pipeline`, {
    method: "POST",
    headers,
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, String(windowSeconds), "NX"],
      ["TTL", key],
    ]),
    signal: AbortSignal.timeout(5_000),
  });

  if (!response.ok) {
    throw new Error(`Upstash HTTP ${response.status}`);
  }

  const results = (await response.json()) as Array<{ result?: unknown }>;
  const count = Number(results[0]?.result ?? 1);
  const rawTtl = Number(results[2]?.result ?? windowSeconds);
  const ttl = Number.isFinite(rawTtl) && rawTtl > 0 ? rawTtl : windowSeconds;

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    resetSeconds: Math.max(1, Math.ceil(ttl)),
  };
}

export async function checkRateLimit(input: {
  policy: RateLimitPolicyName;
  subject: string;
  upstash?: UpstashEnv | null;
  fetchImpl?: typeof fetch;
  nowMs?: number;
}): Promise<RateLimitResult> {
  const { limit, windowSeconds } = RATE_LIMIT_POLICIES[input.policy];
  const key = hashRateLimitKey(input.policy, input.subject);
  const upstash =
    input.upstash !== undefined ? input.upstash : getOptionalUpstashEnv();

  if (upstash) {
    return checkUpstashRateLimit(
      upstash,
      key,
      limit,
      windowSeconds,
      input.fetchImpl ?? fetch,
    );
  }

  return checkMemoryRateLimit(key, limit, windowSeconds, input.nowMs ?? Date.now());
}

export async function enforceRateLimit(
  request: Request,
  policy: RateLimitPolicyName,
  extraSubject?: string,
): Promise<RateLimitResult> {
  const requiresRedis =
    process.env.VERCEL === "1" ||
    process.env.REQUIRE_REDIS_RATE_LIMIT === "true";
  if (requiresRedis && !getOptionalUpstashEnv()) {
    throw new AppApiError(
      "INTERNAL_ERROR",
      "Proteção de taxa (Upstash Redis) não configurada em produção.",
    );
  }

  const ip = extractClientIp(request.headers);
  let subject = ip;
  if (extraSubject) {
    subject = policy === "loginEmail" ? extraSubject : extraSubject + ":" + ip;
  }

  let result: RateLimitResult;
  try {
    result = await checkRateLimit({ policy, subject });
  } catch {
    // Em falha transitória de rede do Redis, registra evento sem PII e cai para
    // fallback em memória limitado em vez de derrubar o painel inteiro.
    console.warn(
      JSON.stringify({
        event: "security.rate_limit.fallback",
        policy,
        timestamp: new Date().toISOString(),
      }),
    );
    const { limit, windowSeconds } = RATE_LIMIT_POLICIES[policy];
    result = checkMemoryRateLimit(
      hashRateLimitKey(policy, subject),
      limit,
      windowSeconds,
      Date.now(),
    );
  }

  if (!result.allowed) {
    console.warn(
      JSON.stringify({
        event: "security.rate_limited",
        policy,
        resetSeconds: result.resetSeconds,
        timestamp: new Date().toISOString(),
      }),
    );
    throw new AppApiError(
      "RATE_LIMITED",
      "Muitas tentativas em pouco tempo. Aguarde alguns instantes e tente novamente.",
      undefined,
      { retryAfterSeconds: result.resetSeconds },
    );
  }

  return result;
}

export async function enforceLoginIdentifier(request: Request, email: string) {
  const subject = email.trim().toLowerCase();
  await enforceRateLimit(request, "loginEmail", subject);
  const pair = await enforceRateLimit(request, "loginPair", subject);
  const attempts = RATE_LIMIT_POLICIES.loginPair.limit - pair.remaining;
  if (attempts > 1) {
    await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempts - 2)));
  }
}

export async function readLoginEmail(request: Request): Promise<string | null> {
  const type = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (type === "application/x-www-form-urlencoded") {
    const fields = new URLSearchParams(await request.text());
    return fields.getAll("email").at(-1)?.trim() || null;
  }
  const body: unknown = await request.json().catch(() => null);
  if (body && typeof body === "object" && "email" in body && typeof body.email === "string") {
    return body.email.trim() || null;
  }
  return null;
}
