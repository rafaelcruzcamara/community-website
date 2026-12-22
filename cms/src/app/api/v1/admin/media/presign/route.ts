import { MediaPresignInputSchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { createPresignedUpload } from "@/modules/media/service";
import { getMediaStorageClient } from "@/modules/media/storage";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    await enforceRateLimit(request, "mediaPresign", session.user.id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const data = MediaPresignInputSchema.parse(rawBody);
    const result = await createPresignedUpload(getDb(), getMediaStorageClient(), {
      data,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(result, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
