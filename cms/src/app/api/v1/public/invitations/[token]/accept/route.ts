import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { acceptInvitation } from "@/modules/identity/service";
import { AcceptInvitationInputSchema } from "@/modules/identity/validation";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    await enforceRateLimit(request, "invitationAccept");
    const { token } = await context.params;

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const body = AcceptInvitationInputSchema.parse(rawBody);
    const member = await acceptInvitation(getDb(), {
      rawToken: token,
      name: body.name,
      password: body.password,
      requestId,
    });

    return NextResponse.json(
      { member },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
