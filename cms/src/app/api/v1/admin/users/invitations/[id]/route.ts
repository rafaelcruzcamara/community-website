import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { revokeInvitation } from "@/modules/identity/service";
import { UuidParamSchema } from "@/modules/identity/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole("owner", request.headers);
    const { id } = await context.params;
    const invitationId = UuidParamSchema.parse(id);

    await revokeInvitation(getDb(), {
      invitationId,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { revoked: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
