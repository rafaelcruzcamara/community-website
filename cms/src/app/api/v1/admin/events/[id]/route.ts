import { UpdateEventInputSchema, UuidSchema } from "@missao-servos/contracts";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AppApiError, createRequestId, errorResponse } from "@/lib/api-error";
import {
  getAdminEventById,
  softDeleteAdminEvent,
  updateAdminEvent,
} from "@/modules/events/service";
import { assertAdminMutationOrigin } from "@/modules/identity/csrf";
import { requireRole } from "@/modules/identity/guards";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    await requireRole(["owner", "editor"], request.headers);
    const { id } = await context.params;
    const eventId = UuidSchema.parse(id);
    const event = await getAdminEventById(getDb(), eventId);

    return NextResponse.json(
      { event },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    const { id } = await context.params;
    const eventId = UuidSchema.parse(id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppApiError(
        "VALIDATION_ERROR",
        "Corpo da requisição inválido.",
      );
    }

    const data = UpdateEventInputSchema.parse(rawBody);
    const event = await updateAdminEvent(getDb(), {
      id: eventId,
      data,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { event },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const requestId = createRequestId();
  try {
    assertAdminMutationOrigin(request);
    const session = await requireRole(["owner", "editor"], request.headers);
    const { id } = await context.params;
    const eventId = UuidSchema.parse(id);

    await softDeleteAdminEvent(getDb(), {
      id: eventId,
      actorId: session.user.id,
      requestId,
    });

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
