import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { getAuthEnv } from "@/lib/env";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";
import { createInvitation } from "@/modules/identity/service";
import { CreateInvitationInputSchema } from "@/modules/identity/validation";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole("owner", request.headers);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const body = CreateInvitationInputSchema.parse(rawBody);
    const env = getAuthEnv();

    const invitation = await createInvitation(getDb(), {
      email: body.email,
      role: body.role,
      actorId: session.user.id,
      requestId,
      baseUrl: env.BETTER_AUTH_URL,
    });

    return NextResponse.json(
      { invitation },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
