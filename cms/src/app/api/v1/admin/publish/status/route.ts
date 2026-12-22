import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { createRequestId, errorResponse } from "@/lib/api-error";
import { getOptionalSitePublicUrl } from "@/lib/env";
import { requireRole } from "@/modules/identity/guards";
import { resolveDeployStatus } from "@/modules/publishing/deploy-status";
import { getLatestPublishJob } from "@/modules/publishing/service";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);
    const url = new URL(request.url);
    const bypassCache = url.searchParams.get("refresh") === "1";

    const lastPublishJob = await getLatestPublishJob(getDb());
    const deployStatus = await resolveDeployStatus({
      lastJob: lastPublishJob
        ? {
            id: lastPublishJob.id,
            status: lastPublishJob.status,
            createdAt: lastPublishJob.createdAt,
            completedAt: lastPublishJob.completedAt,
          }
        : null,
      sitePublicUrl: getOptionalSitePublicUrl(),
      bypassCache,
    });

    return NextResponse.json(
      { deployStatus, lastPublishJob },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
