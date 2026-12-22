import {
  MEDIA_MAX_IMAGE_BYTES,
  MEDIA_MAX_VIDEO_BYTES,
  MediaPresignInputSchema,
} from "@missao-servos/contracts";
import { describe, expect, it, vi } from "vitest";
import { GET as getMediaRoute } from "@/app/api/v1/admin/media/route";
import { DELETE as deleteMediaRoute } from "@/app/api/v1/admin/media/[id]/route";
import type { CmsDatabase } from "@/db";
import { AppApiError } from "@/lib/api-error";
import type { R2StorageClient } from "./r2";
import { confirmMediaUpload, deleteMedia } from "./service";

const mockRequireRole = vi.fn();
const mockAssertOrigin = vi.fn();

vi.mock("@/modules/identity/guards", () => ({
  requireRole: (...args: unknown[]) => mockRequireRole(...args),
}));

vi.mock("@/modules/identity/csrf", () => ({
  assertAdminMutationOrigin: (...args: unknown[]) => mockAssertOrigin(...args),
}));

const UUID_MEDIA = "20000000-0000-4000-8000-000000000010";
const UUID_ACTOR = "10000000-0000-4000-8000-000000000001";

function makePngBytes(width: number, height: number): Uint8Array {
  const buf = new Uint8Array(32);
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(buf.buffer);
  view.setUint32(8, 13, false);
  buf.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  return buf;
}

function makeFakeR2(overrides: Partial<R2StorageClient> = {}): R2StorageClient {
  return {
    publicBaseUrl: "https://media.servosdoespiritosanto.com",
    createPresignedPutUrl: vi.fn(async () => "https://r2.example/put"),
    headObject: vi.fn(async () => ({ contentLength: 2048 })),
    readHeadBytes: vi.fn(async () => makePngBytes(1200, 800)),
    deleteObject: vi.fn(async () => {}),
    ...overrides,
  };
}

function makePendingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: UUID_MEDIA,
    storageKey: `home/${UUID_MEDIA}.png`,
    publicUrl: `https://media.servosdoespiritosanto.com/home/${UUID_MEDIA}.png`,
    folder: "home",
    kind: "image",
    mimeType: "image/png",
    sizeBytes: 2048,
    width: null,
    height: null,
    durationMs: null,
    altDefault: "Foto teste",
    status: "pending",
    uploadedBy: UUID_ACTOR,
    createdAt: new Date("2026-12-21T16:00:00.000Z"),
    deletedAt: null,
    ...overrides,
  };
}

function makeDbForConfirm(pendingRow: ReturnType<typeof makePendingRow>) {
  const updatedRows: unknown[] = [];
  const auditInserts: unknown[] = [];

  const tx = {
    update: () => ({
      set: (values: unknown) => ({
        where: () => {
          updatedRows.push(values);
          return {
            returning: async () => [{ ...pendingRow, ...(values as object) }],
          };
        },
      }),
    }),
    insert: () => ({
      values: async (values: unknown) => {
        auditInserts.push(values);
      },
    }),
  };

  const db = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => [pendingRow],
        }),
      }),
    }),
    transaction: async <T>(fn: (trx: typeof tx) => Promise<T>) => fn(tx),
  };

  return {
    db: db as unknown as CmsDatabase,
    updatedRows,
    auditInserts,
  };
}

function makeDbForDelete(references: {
  ads?: Array<{ id: string; label: string }>;
  events?: Array<{ id: string; title: string }>;
  blocks?: Array<{ pageKey: string; blockKey: string }>;
}) {
  let selectCall = 0;
  let softDeleted = false;

  const tx = {
    update: () => ({
      set: () => ({
        where: async () => {
          softDeleted = true;
        },
      }),
    }),
    insert: () => ({
      values: async () => {},
    }),
  };

  const db: {
    select: () => unknown;
    update: () => unknown;
    insert: () => unknown;
    transaction: <T>(fn: (trx: typeof db) => Promise<T>) => Promise<T>;
  } = {
    select: () => ({
      from: () => ({
        where: () => {
          selectCall += 1;
          if (selectCall === 1) {
            return {
              limit: async () => [
                {
                  id: UUID_MEDIA,
                  publicUrl: `https://media.servosdoespiritosanto.com/home/${UUID_MEDIA}.png`,
                  storageKey: `home/${UUID_MEDIA}.png`,
                  kind: "image",
                },
              ],
            };
          }
          if (selectCall === 2) return Promise.resolve(references.ads ?? []);
          if (selectCall === 3) return Promise.resolve(references.events ?? []);
          if (selectCall === 4) return Promise.resolve(references.blocks ?? []);
          return Promise.resolve([]);
        },
      }),
    }),
    update: () => ({
      set: () => ({
        where: async () => {
          softDeleted = true;
        },
      }),
    }),
    insert: () => ({
      values: async () => {},
    }),
    transaction: async <T>(fn: (trx: typeof db) => Promise<T>) => fn(db),
  };

  void tx;

  return {
    db: db as unknown as CmsDatabase,
    wasSoftDeleted: () => softDeleted,
  };
}

describe("media presign validation", () => {
  it("rejects SVG uploads and oversized image/video limits", () => {
    expect(
      MediaPresignInputSchema.safeParse({
        folder: "ads",
        kind: "image",
        mimeType: "image/svg+xml",
        sizeBytes: 1024,
      }).success,
    ).toBe(false);

    expect(
      MediaPresignInputSchema.safeParse({
        folder: "home",
        kind: "image",
        mimeType: "image/png",
        sizeBytes: MEDIA_MAX_IMAGE_BYTES + 1,
      }).success,
    ).toBe(false);

    expect(
      MediaPresignInputSchema.safeParse({
        folder: "hallel",
        kind: "video",
        mimeType: "video/mp4",
        sizeBytes: MEDIA_MAX_VIDEO_BYTES + 1,
      }).success,
    ).toBe(false);
  });
});

describe("confirmMediaUpload", () => {
  it("activates status='ready' with real dimensions on valid PNG", async () => {
    const { db, updatedRows, auditInserts } = makeDbForConfirm(makePendingRow());
    const r2 = makeFakeR2();

    const asset = await confirmMediaUpload(db, r2, {
      mediaId: UUID_MEDIA,
      actorId: UUID_ACTOR,
      requestId: "req_1",
    });

    expect(asset.status).toBe("ready");
    expect(asset.width).toBe(1200);
    expect(asset.height).toBe(800);
    expect(updatedRows).toHaveLength(1);
    expect(auditInserts).toHaveLength(1);
    expect(r2.deleteObject).not.toHaveBeenCalled();
  });

  it("rejects spoofed SVG/text payload, marks failed, and deletes from R2", async () => {
    const { db, updatedRows } = makeDbForConfirm(makePendingRow());
    const svgBytes = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    const r2 = makeFakeR2({
      readHeadBytes: vi.fn(async () => svgBytes),
    });

    await expect(
      confirmMediaUpload(db, r2, {
        mediaId: UUID_MEDIA,
        actorId: UUID_ACTOR,
        requestId: "req_2",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    expect(updatedRows[0]).toMatchObject({ status: "failed" });
    expect(r2.deleteObject).toHaveBeenCalledWith(
      `home/${UUID_MEDIA}.png`,
      "image",
    );
  });

  it("rejects oversized real object on confirm with 413 and deletes from R2", async () => {
    const { db, updatedRows } = makeDbForConfirm(makePendingRow());
    const r2 = makeFakeR2({
      headObject: vi.fn(async () => ({
        contentLength: MEDIA_MAX_IMAGE_BYTES + 100,
      })),
    });

    await expect(
      confirmMediaUpload(db, r2, {
        mediaId: UUID_MEDIA,
        actorId: UUID_ACTOR,
        requestId: "req_3",
      }),
    ).rejects.toMatchObject({
      code: "PAYLOAD_TOO_LARGE",
      status: 413,
    });

    expect(updatedRows[0]).toMatchObject({ status: "failed" });
    expect(r2.deleteObject).toHaveBeenCalledTimes(1);
  });

  it("confirms the original PNG when CDN delivery uses JPEG", async () => {
    const { db } = makeDbForConfirm(makePendingRow());
    const cloudinary = makeFakeR2({
      inspectStoredObject: vi.fn(async () => ({
        format: "png", resourceType: "image", contentLength: 729204,
        width: 1672, height: 941,
      })),
      readHeadBytes: vi.fn(async () => new Uint8Array([0xff, 0xd8, 0xff, 0xd9])),
    });
    const asset = await confirmMediaUpload(db, cloudinary, {
      mediaId: UUID_MEDIA, actorId: UUID_ACTOR, requestId: "req_png",
    });
    expect(asset).toMatchObject({ status: "ready", mimeType: "image/png", width: 1672, height: 941 });
    expect(cloudinary.readHeadBytes).not.toHaveBeenCalled();
  });

  it("rejects SVG stored format returned by inspectStoredObject even if delivery URL transcodes to PNG", async () => {
    const { db, updatedRows } = makeDbForConfirm(makePendingRow());
    const cloudinary = makeFakeR2({
      inspectStoredObject: vi.fn(async () => ({
        format: "svg",
        resourceType: "image",
        contentLength: 1024,
        width: 100,
        height: 100,
      })),
    });

    await expect(
      confirmMediaUpload(db, cloudinary, {
        mediaId: UUID_MEDIA,
        actorId: UUID_ACTOR,
        requestId: "req_svg",
      }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      status: 400,
    });

    expect(updatedRows[0]).toMatchObject({ status: "failed" });
    expect(cloudinary.deleteObject).toHaveBeenCalledWith(
      `home/${UUID_MEDIA}.png`,
      "image",
    );
  });

  it("rejects oversized stored object returned by inspectStoredObject with 413 and destroys it", async () => {
    const { db, updatedRows } = makeDbForConfirm(makePendingRow());
    const cloudinary = makeFakeR2({
      inspectStoredObject: vi.fn(async () => ({
        format: "png",
        resourceType: "image",
        contentLength: MEDIA_MAX_IMAGE_BYTES + 10,
        width: 4000,
        height: 4000,
      })),
    });

    await expect(
      confirmMediaUpload(db, cloudinary, {
        mediaId: UUID_MEDIA,
        actorId: UUID_ACTOR,
        requestId: "req_oversized",
      }),
    ).rejects.toMatchObject({
      code: "PAYLOAD_TOO_LARGE",
      status: 413,
    });

    expect(updatedRows[0]).toMatchObject({ status: "failed" });
    expect(cloudinary.deleteObject).toHaveBeenCalledWith(
      `home/${UUID_MEDIA}.png`,
      "image",
    );
  });
});

describe("deleteMedia reference protection", () => {
  it("blocks deletion with 409 CONFLICT when referenced in ad_slots and does not call storage.deleteObject", async () => {
    const { db, wasSoftDeleted } = makeDbForDelete({
      ads: [{ id: "ad-leaderboard-retiros", label: "Faixa Retiros" }],
    });
    const storage = makeFakeR2();

    await expect(
      deleteMedia(
        db,
        {
          mediaId: UUID_MEDIA,
          actorId: UUID_ACTOR,
          requestId: "req_4",
        },
        storage,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      status: 409,
    });
    expect(wasSoftDeleted()).toBe(false);
    expect(storage.deleteObject).not.toHaveBeenCalled();
  });

  it("soft-deletes and deletes from storage when no references exist", async () => {
    const { db, wasSoftDeleted } = makeDbForDelete({});
    const storage = makeFakeR2();

    await deleteMedia(
      db,
      {
        mediaId: UUID_MEDIA,
        actorId: UUID_ACTOR,
        requestId: "req_5",
      },
      storage,
    );
    expect(wasSoftDeleted()).toBe(true);
    expect(storage.deleteObject).toHaveBeenCalledWith(
      `home/${UUID_MEDIA}.png`,
      "image",
    );
  });
});

describe("media route auth guards", () => {
  it("returns 401 on GET /api/v1/admin/media without session", async () => {
    mockRequireRole.mockRejectedValueOnce(
      new AppApiError("UNAUTHENTICATED", "Faça login para continuar."),
    );
    const res = await getMediaRoute(
      new Request("http://localhost:3000/api/v1/admin/media"),
    );
    expect(res.status).toBe(401);
  });

  it("returns 403 on DELETE /api/v1/admin/media/[id] for editor role", async () => {
    mockAssertOrigin.mockImplementationOnce(() => {});
    mockRequireRole.mockRejectedValueOnce(
      new AppApiError("FORBIDDEN", "Sem permissão."),
    );
    const res = await deleteMediaRoute(
      new Request(`http://localhost:3000/api/v1/admin/media/${UUID_MEDIA}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: UUID_MEDIA }) },
    );
    expect(res.status).toBe(403);
  });
});
