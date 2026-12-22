import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  buildCloudinaryDeliveryUrl,
  buildCloudinaryPublicId,
  createCloudinaryStorageClient,
  signCloudinaryParams,
} from "./cloudinary";

const TEST_ENV = {
  CLOUDINARY_CLOUD_NAME: "missao-demo",
  CLOUDINARY_API_KEY: "1234567890",
  CLOUDINARY_API_SECRET: "super-secret-cloudinary-key",
  CLOUDINARY_FOLDER_PREFIX: "missao-servos",
};

describe("cloudinary storage adapter", () => {
  it("computes deterministic SHA-1 signature matching Cloudinary spec", () => {
    const params = {
      allowed_formats: "webp",
      timestamp: "1700000000",
      public_id: "missao-servos/home/abc",
      overwrite: "false",
    };
    const expected = crypto
      .createHash("sha1")
      .update(
        "allowed_formats=webp&overwrite=false&public_id=missao-servos/home/abc&timestamp=1700000000super-secret-cloudinary-key",
      )
      .digest("hex");

    expect(signCloudinaryParams(params, TEST_ENV.CLOUDINARY_API_SECRET)).toBe(
      expected,
    );
  });

  it("builds consistent public IDs and HTTPS delivery URLs", () => {
    expect(buildCloudinaryPublicId("missao-servos", "home/foto-1.png")).toBe(
      "missao-servos/home/foto-1",
    );
    expect(
      buildCloudinaryDeliveryUrl(
        "missao-demo",
        "image",
        "missao-servos",
        "home/foto-1.png",
      ),
    ).toBe(
      "https://res.cloudinary.com/missao-demo/image/upload/missao-servos/home/foto-1.png",
    );
    expect(
      buildCloudinaryDeliveryUrl(
        "missao-demo",
        "video",
        "missao-servos",
        "hallel/lual.mp4",
      ),
    ).toBe(
      "https://res.cloudinary.com/missao-demo/video/upload/missao-servos/hallel/lual.mp4",
    );
  });

  it("creates signed POST_MULTIPART upload target with allowed_formats and without exposing apiSecret", async () => {
    const client = createCloudinaryStorageClient(TEST_ENV);
    const target = await client.createUploadTarget?.({
      key: "eventos/capa-1.webp",
      kind: "image",
      contentType: "image/webp",
      contentLength: 4096,
      expiresInSeconds: 300,
    });

    expect(target?.uploadMethod).toBe("POST_MULTIPART");
    expect(target?.uploadUrl).toBe(
      "https://api.cloudinary.com/v1_1/missao-demo/image/upload",
    );
    expect(target?.uploadFields?.api_key).toBe(TEST_ENV.CLOUDINARY_API_KEY);
    expect(target?.uploadFields?.public_id).toBe(
      "missao-servos/eventos/capa-1",
    );
    expect(target?.uploadFields?.allowed_formats).toBe("webp");
    expect(target?.uploadFields?.signature).toMatch(/^[a-f0-9]{40}$/);
    const expectedSig = signCloudinaryParams(
      {
        allowed_formats: "webp",
        overwrite: "false",
        public_id: "missao-servos/eventos/capa-1",
        timestamp: target!.uploadFields!.timestamp!,
      },
      TEST_ENV.CLOUDINARY_API_SECRET,
    );
    expect(target?.uploadFields?.signature).toBe(expectedSig);
    expect(JSON.stringify(target)).not.toContain(
      TEST_ENV.CLOUDINARY_API_SECRET,
    );
  });

  it("inspects stored object via Cloudinary Admin Resource API and returns null on 404", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            format: "PNG",
            resource_type: "image",
            bytes: 4321,
            width: 800,
            height: 600,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(new Response("not found", { status: 404 }));

    const client = createCloudinaryStorageClient(TEST_ENV, fetchMock);
    const inspected = await client.inspectStoredObject?.("home/a.png", "image");
    expect(inspected).toEqual({
      format: "png",
      resourceType: "image",
      contentLength: 4321,
      width: 800,
      height: 600,
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.cloudinary.com/v1_1/missao-demo/resources/image/upload/missao-servos/home/a",
    );
    expect(
      (fetchMock.mock.calls[0]?.[1] as RequestInit | undefined)?.headers,
    ).toMatchObject({
      Authorization: expect.stringMatching(/^Basic /),
    });

    const missing = await client.inspectStoredObject?.("home/missing.png", "image");
    expect(missing).toBeNull();
  });

  it("reads head size, range bytes, and destroys assets using fetchImpl", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 200,
          headers: {
            "content-length": "2048",
            "content-type": "image/png",
          },
        }),
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), {
          status: 206,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: "ok" }), { status: 200 }),
      );

    const client = createCloudinaryStorageClient(TEST_ENV, fetchMock);
    const head = await client.headObject("home/a.png", "image");
    expect(head).toEqual({ contentLength: 2048, contentType: "image/png" });

    const bytes = await client.readHeadBytes("home/a.png", 64, "image");
    expect(Array.from(bytes)).toEqual([0x89, 0x50, 0x4e, 0x47]);

    await client.deleteObject("home/a.png", "image");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2]?.[0]).toBe(
      "https://api.cloudinary.com/v1_1/missao-demo/image/destroy",
    );
  });
});
