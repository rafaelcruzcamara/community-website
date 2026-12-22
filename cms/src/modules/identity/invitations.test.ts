import { hashPassword, verifyPassword } from "better-auth/crypto";
import { describe, expect, it, vi } from "vitest";
import { GET as getAdminMe } from "@/app/api/v1/admin/me/route";
import { GET as getAdminUsers } from "@/app/api/v1/admin/users/route";
import { AppApiError } from "@/lib/api-error";
import {
  generateInviteToken,
  hashInviteToken,
  safeCompareHash,
} from "./tokens";
import {
  AcceptInvitationInputSchema,
  CreateInvitationInputSchema,
  InviteTokenParamSchema,
  UpdateUserInputSchema,
} from "./validation";

const mockRequireSession = vi.fn();
const mockRequireRole = vi.fn();

vi.mock("@/modules/identity/guards", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("./guards")>();
  return {
    ...original,
    requireSession: (...args: Parameters<typeof original.requireSession>) =>
      mockRequireSession(...args),
    requireRole: (...args: Parameters<typeof original.requireRole>) =>
      mockRequireRole(...args),
  };
});

describe("identity tokens & password hashing", () => {
  it("generates CSPRNG tokens and stores only SHA-256 hash", () => {
    const tokenA = generateInviteToken();
    const tokenB = generateInviteToken();
    expect(tokenA).not.toBe(tokenB);
    expect(InviteTokenParamSchema.safeParse(tokenA).success).toBe(true);

    const hashA = hashInviteToken(tokenA);
    expect(hashA).not.toBe(tokenA);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(safeCompareHash(hashA, hashInviteToken(tokenA))).toBe(true);
    expect(safeCompareHash(hashA, hashInviteToken(tokenB))).toBe(false);
    expect(safeCompareHash(hashA, "short")).toBe(false);
  });

  it("hashes and verifies passwords with better-auth scrypt", async () => {
    const hashed = await hashPassword("SenhaSegura2026!");
    expect(hashed).not.toContain("SenhaSegura2026!");
    expect(
      await verifyPassword({ hash: hashed, password: "SenhaSegura2026!" }),
    ).toBe(true);
    expect(
      await verifyPassword({ hash: hashed, password: "SenhaErrada2026!" }),
    ).toBe(false);
  });

  it("validates invitation and user mutation schemas strictly", () => {
    expect(
      CreateInvitationInputSchema.parse({
        email: "  EDITOR@Servos.org ",
        role: "editor",
      }),
    ).toEqual({
      email: "editor@servos.org",
      role: "editor",
    });
    expect(
      CreateInvitationInputSchema.safeParse({
        email: "a@b.com",
        role: "editor",
        extra: true,
      }).success,
    ).toBe(false);

    expect(
      AcceptInvitationInputSchema.safeParse({
        name: "Ana Paula",
        password: "curta",
      }).success,
    ).toBe(false);
    expect(
      AcceptInvitationInputSchema.safeParse({
        name: "Ana Paula",
        password: "SenhaForteComMaisDe10!",
      }).success,
    ).toBe(true);

    expect(UpdateUserInputSchema.safeParse({}).success).toBe(false);
    expect(UpdateUserInputSchema.safeParse({ isActive: false }).success).toBe(
      true,
    );
  });
});

describe("admin identity route handlers enforce 401 and 403", () => {
  it("returns 401 on GET /api/v1/admin/me without session", async () => {
    mockRequireSession.mockRejectedValueOnce(
      new AppApiError("UNAUTHENTICATED", "Faça login para continuar."),
    );

    const response = await getAdminMe(
      new Request("http://localhost:3000/api/v1/admin/me"),
    );
    expect(response.status).toBe(401);
    const body = (await response.json()) as {
      error: { code: string; requestId: string };
    };
    expect(body.error.code).toBe("UNAUTHENTICATED");
    expect(body.error.requestId).toMatch(/^req_/);
  });

  it("returns 403 on GET /api/v1/admin/users for editor role", async () => {
    mockRequireRole.mockRejectedValueOnce(
      new AppApiError(
        "FORBIDDEN",
        "Você não tem permissão para realizar esta ação.",
      ),
    );

    const response = await getAdminUsers(
      new Request("http://localhost:3000/api/v1/admin/users"),
    );
    expect(response.status).toBe(403);
    const body = (await response.json()) as {
      error: { code: string };
    };
    expect(body.error.code).toBe("FORBIDDEN");
  });
});
