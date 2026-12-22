import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { updateTeamMember } from "@/modules/identity/service";
import {
  UpdateUserInputSchema,
  UuidParamSchema,
} from "@/modules/identity/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole("owner", request.headers);
    const { id } = await context.params;
    const parsedId = UuidParamSchema.parse(id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const body = UpdateUserInputSchema.parse(rawBody);
    const member = await updateTeamMember(getDb(), {
      targetUserId: parsedId,
      role: body.role,
      isActive: body.isActive,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { member },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
