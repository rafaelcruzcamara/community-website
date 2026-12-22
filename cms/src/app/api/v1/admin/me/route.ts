import { NextResponse } from "next/server";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { requireSession } from "@/modules/identity/guards";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const session = await requireSession(request.headers);
    return NextResponse.json(
      { user: session.user },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
