import { PageKeySchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { rollbackBlockToRevision } from "@/modules/content/service";
import { RollbackBlockInputSchema } from "@/modules/content/validation";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";

interface RouteContext {
  params: Promise<{ pageKey: string; blockKey: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole("owner", request.headers);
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

    const { revisionId } = RollbackBlockInputSchema.parse(rawBody);
    const block = await rollbackBlockToRevision(getDb(), {
      pageKey: validPageKey,
      blockKey,
      revisionId,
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
