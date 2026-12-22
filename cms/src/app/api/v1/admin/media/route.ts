import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { requireRole } from "@/modules/identity/guards";
import { listMedia } from "@/modules/media/service";
import { ListMediaQuerySchema } from "@/modules/media/validation";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);

    const url = new URL(request.url);
    const query = ListMediaQuerySchema.parse({
      folder: url.searchParams.get("folder") ?? undefined,
      kind: url.searchParams.get("kind") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      cursor: url.searchParams.get("cursor") ?? undefined,
    });

    const result = await listMedia(getDb(), query);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
