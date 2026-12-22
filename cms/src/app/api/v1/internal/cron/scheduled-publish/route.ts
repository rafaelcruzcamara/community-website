import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import { getCronEnv } from "@/lib/env";
import {
  runScheduledPublishCron,
  verifyCronBearerToken,
} from "@/modules/publishing/cron";

async function handleCron(request: Request) {
  const requestId = createRequestId();
  try {
    const authHeader = request.headers.get("authorization");
    let expectedSecret: string;
    try {
      expectedSecret = getCronEnv().CRON_SECRET;
    } catch {
      throw new AppApiError(
        "UNAUTHENTICATED",
        "Credencial de agendamento não configurada.",
      );
    }
    if (!verifyCronBearerToken(authHeader, expectedSecret)) {
      throw new AppApiError(
        "UNAUTHENTICATED",
        "Credencial de agendamento inválida.",
      );
    }

    const result = await runScheduledPublishCron(getDb(), {
      authHeader,
      expectedSecret,
      requestId,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function POST(request: Request) {
  return handleCron(request);
}

export async function GET(request: Request) {
  return handleCron(request);
}
