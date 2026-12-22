import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { publishSite } from "@/modules/publishing/service";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    await enforceRateLimit(request, "publish", session.user.id);

    const rawIdempotencyKey = request.headers.get("idempotency-key")?.trim();
    if (rawIdempotencyKey && rawIdempotencyKey.length > 120) {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Cabeçalho Idempotency-Key inválido.",
      );
    }

    const result = await publishSite(getDb(), {
      actorId: session.user.id,
      triggerSource: "manual",
      requestId,
      idempotencyKey: rawIdempotencyKey || requestId,
    });

    return NextResponse.json(result, {
      status: result.debounced ? 202 : 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
