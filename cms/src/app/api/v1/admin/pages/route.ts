import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { listPagesSummary } from "@/modules/content/service";
import { requireRole } from "@/modules/identity/guards";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);
    const pages = await listPagesSummary(getDb());
    return NextResponse.json(
      { pages },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
