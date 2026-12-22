import { CreateEventInputSchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import {
  ListAdminEventsQuerySchema,
  createAdminEvent,
  listAdminEvents,
} from "@/modules/events/service";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);
    const { searchParams } = new URL(request.url);
    const query = ListAdminEventsQuerySchema.parse({
      status: searchParams.get("status") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
    });

    const result = await listAdminEvents(getDb(), query);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);

    const rawIdempotencyKey = request.headers.get("idempotency-key")?.trim();
    if (rawIdempotencyKey && rawIdempotencyKey.length > 120) {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Cabeçalho Idempotency-Key inválido.",
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const data = CreateEventInputSchema.parse(rawBody);
    const { event, replayed } = await createAdminEvent(getDb(), {
      data,
      actorId: session.user.id,
      requestId,
      idempotencyKey: rawIdempotencyKey || undefined,
    });

    return NextResponse.json(
      { event },
      { status: replayed ? 200 : 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
