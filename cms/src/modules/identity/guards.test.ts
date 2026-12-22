import { AppApiError } from "@/lib/api-error";
import { describe, expect, it } from "vitest";
import { assertSameOrigin } from "./csrf";
import { requireRole, requireSession, type SessionResolver } from "./guards";

const NOW_PLUS_HOUR = new Date(Date.now() + 60 * 60 * 1000);

function makeResolver(
  result: Awaited<ReturnType<SessionResolver>>,
): SessionResolver {
  return async () => result;
}

describe("identity guards (fail-closed + RBAC)", () => {
  it("returns 401 UNAUTHENTICATED when no session exists", async () => {
    await expect(
      requireSession(new Headers(), makeResolver(null)),
    ).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    });
  });

  it("fails closed with 401 when session provider throws", async () => {
    const failingResolver: SessionResolver = async () => {
      throw new Error("DB connection lost");
    };
    await expect(
      requireSession(new Headers(), failingResolver),
    ).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      status: 401,
    });
  });

  it("rejects inactive user or invalid role with 403 FORBIDDEN", async () => {
    await expect(
      requireSession(
        new Headers(),
        makeResolver({
          session: { id: "sess-1", expiresAt: NOW_PLUS_HOUR },
          user: {
            id: "u-1",
            email: "inativo@servos.org",
            name: "Inativo",
            role: "editor",
            isActive: false,
          },
        }),
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });

    await expect(
      requireSession(
        new Headers(),
        makeResolver({
          session: { id: "sess-2", expiresAt: NOW_PLUS_HOUR },
          user: {
            id: "u-2",
            email: "estranho@servos.org",
            name: "Estranho",
            role: "superadmin",
            isActive: true,
          },
        }),
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });

    await expect(
      requireSession(
        new Headers(),
        makeResolver({
          session: { id: "sess-missing-active", expiresAt: NOW_PLUS_HOUR },
          user: {
            id: "u-missing",
            email: "semflag@servos.org",
            name: "Sem Flag",
            role: "editor",
            isActive: undefined,
          },
        }),
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("denies editor on owner-only routes and allows owner", async () => {
    const editorResolver = makeResolver({
      session: { id: "sess-3", expiresAt: NOW_PLUS_HOUR },
      user: {
        id: "u-3",
        email: "editor@servos.org",
        name: "Editor",
        role: "editor",
        isActive: true,
      },
    });
    const ownerResolver = makeResolver({
      session: { id: "sess-4", expiresAt: NOW_PLUS_HOUR },
      user: {
        id: "u-4",
        email: "owner@servos.org",
        name: "Owner",
        role: "owner",
        isActive: true,
      },
    });

    await expect(
      requireRole("owner", new Headers(), editorResolver),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });

    const ownerSession = await requireRole(
      "owner",
      new Headers(),
      ownerResolver,
    );
    expect(ownerSession.user.role).toBe("owner");
  });

  it("enforces same-origin CSRF validation on mutations", () => {
    const allowed = "https://admin.servosdoespiritosanto.com";

    expect(() =>
      assertSameOrigin(
        new Request(`${allowed}/api/v1/admin/users/invitations`, {
          method: "POST",
          headers: { origin: allowed },
        }),
        allowed,
      ),
    ).not.toThrow();

    expect(() =>
      assertSameOrigin(
        new Request(`${allowed}/api/v1/admin/users/invitations`, {
          method: "POST",
          headers: { referer: `${allowed}/equipe` },
        }),
        allowed,
      ),
    ).not.toThrow();

    const rejectedHeaders: Record<string, string>[] = [
      {},
      { origin: "https://evil.example" },
      { referer: "https://evil.example/form" },
      { origin: "null", referer: `${allowed}/equipe` },
    ];
    for (const headers of rejectedHeaders) {
      try {
        assertSameOrigin(
          new Request(`${allowed}/api/v1/admin/users/invitations`, {
            method: "POST",
            headers,
          }),
          allowed,
        );
        throw new Error("Should have rejected origin");
      } catch (error) {
        expect(error).toBeInstanceOf(AppApiError);
        expect((error as AppApiError).status).toBe(403);
      }
    }
  });
});
