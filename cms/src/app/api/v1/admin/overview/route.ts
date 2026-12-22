import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { requireRole } from "@/modules/identity/guards";
import { getAdminOverview } from "@/modules/publishing/service";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const session = await requireRole(["owner", "editor"], request.headers);
    const overview = await getAdminOverview(getDb(), {
      includeIdentityLogs: session.user.role === "owner",
    });
    return NextResponse.json(
      { overview },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
