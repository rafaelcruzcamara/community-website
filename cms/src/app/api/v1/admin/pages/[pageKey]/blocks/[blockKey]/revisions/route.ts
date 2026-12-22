import { PageKeySchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { listBlockRevisions } from "@/modules/content/service";
import { requireRole } from "@/modules/identity/guards";

interface RouteContext {
  params: Promise<{ pageKey: string; blockKey: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);
    const { pageKey, blockKey } = await context.params;
    const validPageKey = PageKeySchema.parse(pageKey);
    const revisions = await listBlockRevisions(getDb(), {
      pageKey: validPageKey,
      blockKey,
    });
    return NextResponse.json(
      { revisions },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
