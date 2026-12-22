import { toNextJsHandler } from "better-auth/next-js";
import { errorResponse } from "@/lib/api-error";
import { getAuth } from "@/lib/auth";
import { readLoginEmail, enforceLoginIdentifier, enforceRateLimit } from "@/lib/rate-limit";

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
    const pathname = new URL(request.url).pathname.replace(/\/+$/, "");
    if (!pathname.endsWith("/sign-out")) {
      await enforceRateLimit(request, "login");
      if (pathname.endsWith("/sign-in/email")) {
        const email = await readLoginEmail(request.clone());
        if (email) {
          await enforceLoginIdentifier(request, email);
        }
      }
    }
    const handler = toNextJsHandler(getAuth());
    return await handler.POST(request);
  } catch (error) {
    return errorResponse(error);
  }
}
