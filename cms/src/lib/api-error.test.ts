import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AppApiError, toApiErrorPayload } from "./api-error";

describe("api-error envelope", () => {
  it("formats AppApiError with exact status, code, details, and requestId", () => {
    const err = new AppApiError("CONFLICT", "Mídia em uso.", [
      { path: "mediaId", message: "Referenciada por 1 anúncio." },
    ]);
    const result = toApiErrorPayload(err, "req_test_1");

    expect(result.status).toBe(409);
    expect(result.body).toEqual({
      error: {
        code: "CONFLICT",
        message: "Mídia em uso.",
        details: [{ path: "mediaId", message: "Referenciada por 1 anúncio." }],
        requestId: "req_test_1",
      },
    });
  });

  it("maps ZodError to 400 VALIDATION_ERROR with field details", () => {
    const schema = z.object({ href: z.string().min(1) }).strict();
    const parsed = schema.safeParse({ href: "", extra: 1 });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const result = toApiErrorPayload(parsed.error, "req_test_2");
    expect(result.status).toBe(400);
    expect(result.body.error.code).toBe("VALIDATION_ERROR");
    expect(result.body.error.details?.length).toBeGreaterThanOrEqual(1);
    expect(result.body.error.requestId).toBe("req_test_2");
  });

  it("masks unknown errors as 500 INTERNAL_ERROR without leaking stack trace", () => {
    const result = toApiErrorPayload(
      new Error("SENSITIVE_DB_PASSWORD_OR_SQL"),
      "req_test_3",
    );

    expect(result.status).toBe(500);
    expect(result.body.error.code).toBe("INTERNAL_ERROR");
    expect(result.body.error.message).not.toContain("SENSITIVE");
    expect(JSON.stringify(result.body)).not.toContain("stack");
  });
});
