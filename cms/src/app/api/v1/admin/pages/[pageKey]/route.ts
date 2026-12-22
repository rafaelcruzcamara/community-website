import { PageKeySchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { getPageBlocks } from "@/modules/content/service";
import { requireRole } from "@/modules/identity/guards";

interface RouteContext {
  params: Promise<{ pageKey: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);
    const { pageKey } = await context.params;
    const validPageKey = PageKeySchema.parse(pageKey);
    const blocks = await getPageBlocks(getDb(), validPageKey);
    return NextResponse.json(
      { pageKey: validPageKey, blocks },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
