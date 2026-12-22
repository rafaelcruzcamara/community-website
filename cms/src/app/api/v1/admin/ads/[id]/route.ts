import {
  AdSlotIdSchema,
  UpdateAdSlotInputSchema,
} from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { updateAdminAd } from "@/modules/ads/service";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    const { id } = await context.params;
    const adId = AdSlotIdSchema.parse(id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const data = UpdateAdSlotInputSchema.parse(rawBody);
    const ad = await updateAdminAd(getDb(), {
      adId,
      data,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { ad },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
