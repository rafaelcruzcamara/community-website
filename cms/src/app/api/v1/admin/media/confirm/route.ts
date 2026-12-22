import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { confirmMediaUpload } from "@/modules/media/service";
import { getMediaStorageClient } from "@/modules/media/storage";
import { ConfirmMediaInputSchema } from "@/modules/media/validation";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    await enforceRateLimit(request, "mediaConfirm", session.user.id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const { mediaId } = ConfirmMediaInputSchema.parse(rawBody);
    const media = await confirmMediaUpload(getDb(), getMediaStorageClient(), {
      mediaId,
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
