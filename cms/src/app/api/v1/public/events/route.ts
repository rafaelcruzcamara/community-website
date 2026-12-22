import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { listPublicEvents } from "@/modules/events/service";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await enforceRateLimit(request, "publicRead");
    const events = await listPublicEvents(getDb());
    return NextResponse.json(
      { events },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
