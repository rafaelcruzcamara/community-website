import { MediaUpdateInputSchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { UuidParamSchema } from "@/modules/identity/validation";
import { deleteMedia, updateMedia } from "@/modules/media/service";
import { getMediaStorageClient } from "@/modules/media/storage";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    const { id } = await context.params;
    const mediaId = UuidParamSchema.parse(id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const data = MediaUpdateInputSchema.parse(rawBody);
    const media = await updateMedia(getDb(), {
      mediaId,
      data,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { media },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole("owner", request.headers);
    const { id } = await context.params;
    const mediaId = UuidParamSchema.parse(id);

    let storage;
    try {
      storage = getMediaStorageClient();
    } catch {
      storage = undefined;
    }

    await deleteMedia(
      getDb(),
      {
        mediaId,
        actorId: session.user.id,
        requestId,
      },
      storage,
    );

    return NextResponse.json(
      { deleted: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
