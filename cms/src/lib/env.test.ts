import { describe, expect, it } from "vitest";
import {
  EnvValidationError,
  parseAuthEnv,
  parseDatabaseEnv,
  parseServerEnv,
} from "./env";

describe("env validation", () => {
  it("accepts valid database and auth envs", () => {
    expect(
      parseDatabaseEnv({
        DATABASE_URL: "postgresql://user:pass@localhost:5432/missao",
      }).DATABASE_URL,
    ).toBe("postgresql://user:pass@localhost:5432/missao");

    const authEnv = parseAuthEnv({
      DATABASE_URL: "postgres://user:pass@localhost:5432/missao",
      BETTER_AUTH_SECRET: "s".repeat(32),
      BETTER_AUTH_URL: "http://localhost:3000",
    });
    expect(authEnv.BETTER_AUTH_URL).toBe("http://localhost:3000");
  });

  it("rejects missing or invalid values without echoing secret values", () => {
    const secretValue = "super-secret-short-value-do-not-leak";
    try {
      parseAuthEnv({
        DATABASE_URL: "mysql://bad",
        BETTER_AUTH_SECRET: secretValue,
        BETTER_AUTH_URL: "not-a-url",
      });
      throw new Error("Should have thrown EnvValidationError");
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const envError = error as EnvValidationError;
      expect(envError.invalidKeys).toContain("DATABASE_URL");
      expect(envError.invalidKeys).toContain("BETTER_AUTH_URL");
      expect(envError.message).not.toContain(secretValue);
      expect(envError.message).not.toContain("mysql://bad");
    }

    expect(() =>
      parseAuthEnv({
        DATABASE_URL: "postgresql://user:pass@localhost:5432/missao",
        BETTER_AUTH_SECRET: "curto",
        BETTER_AUTH_URL: "https://admin.servosdoespiritosanto.com",
      }),
    ).toThrowError(EnvValidationError);

    expect(() =>
      parseAuthEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://user:pass@db.example/missao",
        BETTER_AUTH_SECRET: "s".repeat(32),
        BETTER_AUTH_URL: "http://admin.servosdoespiritosanto.com",
      }),
    ).toThrowError(EnvValidationError);

    expect(
      parseAuthEnv({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://user:pass@db.example/missao",
        BETTER_AUTH_SECRET: "s".repeat(32),
        BETTER_AUTH_URL: "http://127.0.0.1:3100",
      }).BETTER_AUTH_URL,
    ).toBe("http://127.0.0.1:3100");
  });

  it("validates complete server env and rejects http in production-only URLs", () => {
    const full = {
      DATABASE_URL: "postgresql://user:pass@db.example/missao",
      BETTER_AUTH_SECRET: "a".repeat(32),
      BETTER_AUTH_URL: "https://admin.servosdoespiritosanto.com",
      R2_ACCOUNT_ID: "acc",
      R2_ACCESS_KEY_ID: "key",
      R2_SECRET_ACCESS_KEY: "secret",
      R2_BUCKET_NAME: "missao-servos-media",
      R2_PUBLIC_BASE_URL: "https://media.servosdoespiritosanto.com",
      SITE_DEPLOY_HOOK_URL: "https://api.cloudflare.com/client/v4/hook",
      CRON_SECRET: "c".repeat(32),
      UPSTASH_REDIS_REST_URL: "https://redis.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "token",
      RESEND_API_KEY: "re_test_key",
      EMAIL_FROM: "no-reply@servosdoespiritosanto.com",
      OWNER_BOOTSTRAP_EMAIL: "dono@servosdoespiritosanto.com",
    };

    expect(parseServerEnv(full).R2_BUCKET_NAME).toBe("missao-servos-media");
    expect(() =>
      parseServerEnv({
        ...full,
        SITE_DEPLOY_HOOK_URL: "http://insecure.example/hook",
      }),
    ).toThrowError(EnvValidationError);
  });
});
