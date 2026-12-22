import { AppApiError } from "@/lib/api-error";
import { getAuthEnv } from "@/lib/env";

function extractHeaderOrigin(rawValue: string | null): string | null {
  if (!rawValue) return null;
  try {
    return new URL(rawValue).origin;
  } catch {
    return null;
  }
}

export function assertSameOrigin(request: Request, allowedOrigin: string): void {
  const originHeader = request.headers.get("origin");
  const requestOrigin =
    originHeader !== null
      ? extractHeaderOrigin(originHeader)
      : extractHeaderOrigin(request.headers.get("referer"));

  if (!requestOrigin || requestOrigin !== allowedOrigin) {
    throw new AppApiError("FORBIDDEN", "Origem da requisição não autorizada.");
  }
}

export function assertAdminMutationOrigin(request: Request): void {
  const allowedOrigin = new URL(getAuthEnv().BETTER_AUTH_URL).origin;
  assertSameOrigin(request, allowedOrigin);
}
