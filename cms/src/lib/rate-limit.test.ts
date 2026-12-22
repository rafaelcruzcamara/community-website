import { afterEach, describe, expect, it, vi } from "vitest";
import { AppApiError } from "./api-error";
import {
  RATE_LIMIT_POLICIES,
  checkRateLimit,
  enforceRateLimit,
  enforceLoginIdentifier,
  readLoginEmail,
  extractClientIp,
  hashRateLimitKey,
  resetInMemoryRateLimitStore,
} from "./rate-limit";

afterEach(() => {
  resetInMemoryRateLimitStore();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("rate limit helper", () => {
  it("hashes keys so raw IP addresses and emails are never stored", () => {
    const key = hashRateLimitKey("login", "admin@example.com:203.0.113.10");
    expect(key.startsWith("rl:login:")).toBe(true);
    expect(key).not.toContain("203.0.113.10");
    expect(key).not.toContain("admin@example.com");
  });

  it("blocks requests exceeding policy limit and resets after window expires", async () => {
    const startMs = 1_700_000_000_000;
    const { limit, windowSeconds } = RATE_LIMIT_POLICIES.login;

    for (let i = 0; i < limit; i++) {
      const res = await checkRateLimit({
        policy: "login",
        subject: "203.0.113.10",
        upstash: null,
        nowMs: startMs,
      });
      expect(res.allowed).toBe(true);
    }

    const blocked = await checkRateLimit({
      policy: "login",
      subject: "203.0.113.10",
      upstash: null,
      nowMs: startMs + 10_000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetSeconds).toBeGreaterThan(0);

    const afterReset = await checkRateLimit({
      policy: "login",
      subject: "203.0.113.10",
      upstash: null,
      nowMs: startMs + windowSeconds * 1000 + 1,
    });
    expect(afterReset.allowed).toBe(true);
  });

  it("throws 429 AppApiError with Retry-After header via enforceRateLimit", async () => {
    const makeRequest = () =>
      new Request("http://127.0.0.1:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.42" },
      });

    for (let i = 0; i < RATE_LIMIT_POLICIES.login.limit; i++) {
      await enforceRateLimit(makeRequest(), "login");
    }

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    let caught: unknown;
    try {
      await enforceRateLimit(makeRequest(), "login");
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(AppApiError);
    expect((caught as AppApiError).code).toBe("RATE_LIMITED");
    expect((caught as AppApiError).status).toBe(429);
    expect((caught as AppApiError).extraHeaders?.["Retry-After"]).toBeTruthy();
    expect(JSON.stringify(warnSpy.mock.calls)).not.toContain("198.51.100.42");
    warnSpy.mockRestore();
  });

  it("calls Upstash Redis REST pipeline atomically with INCR + EXPIRE NX + TTL", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([{ result: 1 }, { result: 1 }, { result: 600 }]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([{ result: 11 }, { result: 0 }, { result: 500 }]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const upstash = {
      UPSTASH_REDIS_REST_URL: "https://example-upstash.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "secret-upstash-token",
    };

    const first = await checkRateLimit({
      policy: "publish",
      subject: "owner-1:203.0.113.9",
      upstash,
      fetchImpl: fetchMock,
    });
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(9);
    expect(first.resetSeconds).toBe(600);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://example-upstash.upstash.io/pipeline",
    );
    const firstBody = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit | undefined)?.body),
    ) as unknown[][];
    expect(firstBody[0]?.[0]).toBe("INCR");
    expect(firstBody[1]).toEqual([
      "EXPIRE",
      firstBody[0]?.[1],
      String(RATE_LIMIT_POLICIES.publish.windowSeconds),
      "NX",
    ]);
    expect(firstBody[2]?.[0]).toBe("TTL");
    expect(
      (fetchMock.mock.calls[0]?.[1] as RequestInit | undefined)?.headers,
    ).toMatchObject({
      Authorization: "Bearer secret-upstash-token",
    });

    const overLimit = await checkRateLimit({
      policy: "publish",
      subject: "owner-1:203.0.113.9",
      upstash,
      fetchImpl: fetchMock,
    });
    expect(overLimit.allowed).toBe(false);
    expect(overLimit.resetSeconds).toBe(500);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("prefers x-vercel-forwarded-for over spoofed x-forwarded-for and fails closed on Vercel without Upstash", async () => {
    const spoofed = new Headers({
      "x-vercel-forwarded-for": "198.51.100.77, 10.0.0.1",
      "x-forwarded-for": "203.0.113.1",
      "x-real-ip": "192.0.2.5",
    });
    expect(extractClientIp(spoofed)).toBe("198.51.100.77");

    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    await expect(
      enforceRateLimit(
        new Request("http://127.0.0.1:3000/api/auth/sign-in/email", {
          method: "POST",
        }),
        "login",
      ),
    ).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      status: 500,
    });
  });
});

it("limits the same email across IPs and slows repeated pairs", async () => {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  vi.useFakeTimers();
  const attempt = (ip: number) => enforceLoginIdentifier(
    new Request("https://example.org", { headers: { "x-real-ip": "192.0.2." + ip } }),
    ip === 1 ? " User@example.org " : "user@example.org",
  );
  await attempt(1);
  for (const delay of [250, 500, 1000, 2000]) {
    const pending = attempt(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(delay);
    await pending;
  }
  await expect(attempt(1)).rejects.toMatchObject({ status: 429 });
  for (let ip = 2; ip <= 5; ip++) await attempt(ip);
  await expect(attempt(6)).rejects.toMatchObject({ status: 429 });
});

it("extracts the login identifier from JSON and form submissions", async () => {
  for (const body of [new URLSearchParams({ email: "user@example.org" }), JSON.stringify({ email: "user@example.org" })]) {
    const request = new Request("https://example.org/api/auth/sign-in/email", { method: "POST", body });
    expect(await readLoginEmail(request)).toBe("user@example.org");
  }
});
