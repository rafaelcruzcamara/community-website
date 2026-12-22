import { toNextJsHandler } from "better-auth/next-js";
import { errorResponse } from "@/lib/api-error";
import { getAuth } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    const handler = toNextJsHandler(getAuth());
    return await handler.GET(request);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const pathname = new URL(request.url).pathname;
    if (!pathname.endsWith("/sign-out")) {
      await enforceRateLimit(request, "login");
      if (pathname.endsWith("/sign-in/email")) {
        const body = (await request
          .clone()
          .json()
          .catch(() => null)) as { email?: unknown } | null;
        if (typeof body?.email === "string" && body.email.trim()) {
          await enforceRateLimit(
            request,
            "login",
            `email:${body.email.trim().toLowerCase()}`,
          );
        }
      }
    }
    const handler = toNextJsHandler(getAuth());
    return await handler.POST(request);
  } catch (error) {
    return errorResponse(error);
  }
}
