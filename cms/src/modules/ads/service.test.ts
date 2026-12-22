import { describe, expect, it, vi } from "vitest";
import { GET as getAdminAdsRoute } from "@/app/api/v1/admin/ads/route";
import { PATCH as patchAdminAdRoute } from "@/app/api/v1/admin/ads/[id]/route";
import type { CmsDatabase } from "@/db";
import { AppApiError } from "@/lib/api-error";
import {
  getPublicBootstrapV1,
  promoteAdSlotsToPublished,
  updateAdminAd,
} from "./service";
import { isAdSlotActiveAt } from "./visibility";

const mockRequireRole = vi.fn();
const mockAssertOrigin = vi.fn();

vi.mock("@/modules/identity/guards", () => ({
  requireRole: (...args: unknown[]) => mockRequireRole(...args),
}));

vi.mock("@/modules/identity/csrf", () => ({
  assertAdminMutationOrigin: (...args: unknown[]) => mockAssertOrigin(...args),
}));

const MEDIA_ID = "20000000-0000-4000-8000-000000000001";
const ACTOR_ID = "10000000-0000-4000-8000-000000000001";

function makeInMemoryAdDb() {
  const adRow = {
    id: "ad-leaderboard-retiros",
    pageKey: "home",
    label: "Faixa Retiros na Chácara",
    format: "leaderboard",
    draftIsVisible: true,
    publishedIsVisible: true,
    draftMediaId: MEDIA_ID,
    publishedMediaId: MEDIA_ID,
    draftAlt: "Chácara São José",
    publishedAlt: "Chácara São José",
    draftAriaLabel: "Conhecer a Chácara São José",
    publishedAriaLabel: "Conhecer a Chácara São José",
    draftHref: "/cessao.html",
    publishedHref: "/cessao.html",
    draftExternal: false,
    publishedExternal: false,
    draftObjectPosition: "center center",
    publishedObjectPosition: "center center",
    draftStartsAt: null as Date | null,
    publishedStartsAt: null as Date | null,
    draftEndsAt: null as Date | null,
    publishedEndsAt: null as Date | null,
    hasUnpublishedChanges: false,
    updatedBy: ACTOR_ID,
    updatedAt: new Date("2026-12-21T16:00:00.000Z"),
  };

  const mediaRow = {
    id: MEDIA_ID,
    publicUrl: "https://media.servosdoespiritosanto.com/ads/retiro.webp",
    width: 1200,
    height: 400,
    altDefault: "Chácara São José",
    status: "ready",
    deletedAt: null,
  };

  const auditEntries: unknown[] = [];

  const tx = {
    select: () => ({
      from: () => ({
        where: () => {
          const promise = Promise.resolve([adRow]);
          return Object.assign(promise, {
            limit: async () =>
              callCount++ % 2 === 0 ? [adRow] : [mediaRow],
          });
        },
      }),
    }),
    update: () => ({
      set: (values: Record<string, unknown>) => ({
        where: () => {
          Object.assign(adRow, values);
          return {
            returning: async () => [adRow],
          };
        },
      }),
    }),
    insert: () => ({
      values: async (values: unknown) => {
        auditEntries.push(values);
      },
    }),
  };

  let callCount = 0;

  const db = {
    select: () => ({
      from: () => ({
        orderBy: async () => [adRow],
        where: async () => [mediaRow],
      }),
    }),
    transaction: async <T>(fn: (trx: typeof tx) => Promise<T>) => fn(tx),
  };

  return { db: db as unknown as CmsDatabase, adRow, auditEntries };
}

describe("ads visibility window", () => {
  const start = new Date("2026-12-20T12:00:00Z");
  const end = new Date("2026-12-31T12:00:00Z");

  it("evaluates isVisible and optional scheduling window accurately in America/Cuiaba civil dates", () => {
    expect(
      isAdSlotActiveAt(
        { isVisible: false, startsAt: null, endsAt: null },
        new Date("2026-12-25T12:00:00Z"),
      ),
    ).toBe(false);
    expect(
      isAdSlotActiveAt(
        { isVisible: true, startsAt: start, endsAt: end },
        new Date("2026-12-19T12:00:00Z"),
      ),
    ).toBe(false);
    expect(
      isAdSlotActiveAt(
        { isVisible: true, startsAt: start, endsAt: end },
        new Date("2026-12-25T12:00:00Z"),
      ),
    ).toBe(true);
    expect(
      isAdSlotActiveAt(
        { isVisible: true, startsAt: start, endsAt: end },
        new Date("2027-01-01T12:00:00Z"),
      ),
    ).toBe(false);
  });
});

describe("ads draft -> publish -> public bootstrap tracer bullet", () => {
  it("saves visibility toggle in draft without leaking to bootstrap until promoted", async () => {
    const { db, auditEntries } = makeInMemoryAdDb();

    // 1. Toggle OFF in draft
    const draftUpdated = await updateAdminAd(db, {
      adId: "ad-leaderboard-retiros",
      data: {
        isVisible: false,
        mediaId: MEDIA_ID,
        alt: "Chácara São José",
        ariaLabel: "Conhecer a Chácara São José",
        href: "/cessao.html",
        external: false,
        objectPosition: "50% 50%",
        startsAt: null,
        endsAt: null,
      },
      actorId: ACTOR_ID,
      requestId: "req_toggle",
    });

    expect(draftUpdated.isVisible).toBe(false);
    expect(draftUpdated.publishedIsVisible).toBe(true);
    expect(draftUpdated.hasUnpublishedChanges).toBe(true);
    expect(auditEntries[0]).toMatchObject({ action: "ad.toggle_visibility" });

    // 2. Public bootstrap still reflects published=true before publish
    const beforePublish = await getPublicBootstrapV1(db);
    expect(beforePublish.ads[0]?.visible).toBe(true);

    // 3. Promote draft -> published
    const promoted = await promoteAdSlotsToPublished(db, {
      actorId: ACTOR_ID,
      requestId: "req_publish",
    });
    expect(promoted).toBe(1);

    // 4. Public bootstrap now reflects visible=false
    const afterPublish = await getPublicBootstrapV1(db);
    expect(afterPublish.ads[0]?.visible).toBe(false);
  });
});

describe("ads route auth and edge validation", () => {
  it("returns 401 on GET /api/v1/admin/ads without session", async () => {
    mockRequireRole.mockRejectedValueOnce(
      new AppApiError("UNAUTHENTICATED", "Faça login para continuar."),
    );
    const res = await getAdminAdsRoute(
      new Request("http://localhost:3000/api/v1/admin/ads"),
    );
    expect(res.status).toBe(401);
  });

  it("rejects unsafe href and inverted dates on PATCH /api/v1/admin/ads/[id]", async () => {
    mockAssertOrigin.mockImplementation(() => {});
    mockRequireRole.mockResolvedValue({
      user: { id: ACTOR_ID, role: "owner" },
    });

    const badHref = await patchAdminAdRoute(
      new Request("http://localhost:3000/api/v1/admin/ads/ad-leaderboard-retiros", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isVisible: false,
          mediaId: MEDIA_ID,
          alt: "Alt",
          ariaLabel: "Aria",
          href: "javascript:alert(1)",
          external: false,
          objectPosition: "50% 50%",
          startsAt: null,
          endsAt: null,
        }),
      }),
      { params: Promise.resolve({ id: "ad-leaderboard-retiros" }) },
    );
    expect(badHref.status).toBe(400);

    const badDates = await patchAdminAdRoute(
      new Request("http://localhost:3000/api/v1/admin/ads/ad-leaderboard-retiros", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isVisible: true,
          mediaId: MEDIA_ID,
          alt: "Alt",
          ariaLabel: "Aria",
          href: "/cessao.html",
          external: false,
          objectPosition: "50% 50%",
          startsAt: "2026-12-31T00:00:00Z",
          endsAt: "2026-12-20T00:00:00Z",
        }),
      }),
      { params: Promise.resolve({ id: "ad-leaderboard-retiros" }) },
    );
    expect(badDates.status).toBe(400);
  });
});
