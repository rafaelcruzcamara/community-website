import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { requireRole } from "@/modules/identity/guards";
import { listTeamAndInvitations } from "@/modules/identity/service";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireRole("owner", request.headers);
    const overview = await listTeamAndInvitations(getDb());
    return NextResponse.json(overview, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
