import { PageKeySchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { updateContentBlock } from "@/modules/content/service";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";

interface RouteContext {
  params: Promise<{ pageKey: string; blockKey: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    const { pageKey, blockKey } = await context.params;
    const validPageKey = PageKeySchema.parse(pageKey);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const block = await updateContentBlock(getDb(), {
      pageKey: validPageKey,
      blockKey,
      rawData: rawBody,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { block },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
