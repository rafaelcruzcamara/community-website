import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getInvitationPreview } from "@/modules/identity/service";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    await enforceRateLimit(request, "invitationPreview");
    const { token } = await context.params;
    const invitation = await getInvitationPreview(getDb(), token);
    return NextResponse.json(
      { invitation },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
