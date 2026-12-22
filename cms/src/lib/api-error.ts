import { NextResponse } from "next/server";
import { ZodError } from "zod";

export const API_ERROR_CODES = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

export type ApiErrorCode = keyof typeof API_ERROR_CODES;

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
    requestId: string;
  };
}

export class AppApiError extends Error {
  public readonly status: number;
  public readonly extraHeaders?: Record<string, string>;

  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: ApiErrorDetail[],
    options?: {
      cause?: unknown;
      retryAfterSeconds?: number;
      extraHeaders?: Record<string, string>;
    },
  ) {
    super(message, options?.cause ? { cause: options.cause } : undefined);
    this.name = "AppApiError";
    this.status = API_ERROR_CODES[code];
    const headers: Record<string, string> = { ...(options?.extraHeaders ?? {}) };
    if (
      typeof options?.retryAfterSeconds === "number" &&
      Number.isFinite(options.retryAfterSeconds) &&
      options.retryAfterSeconds > 0
    ) {
      headers["Retry-After"] = String(Math.ceil(options.retryAfterSeconds));
    }
    this.extraHeaders = Object.keys(headers).length > 0 ? headers : undefined;
  }
}

export function createRequestId(): string {
  return `req_${crypto.randomUUID()}`;
}

export function toApiErrorPayload(
  error: unknown,
  requestId: string,
): { status: number; body: ApiErrorEnvelope } {
  if (error instanceof AppApiError) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details && error.details.length > 0
            ? { details: error.details }
            : {}),
          requestId,
        },
      },
    };
  }

  if (error instanceof ZodError) {
    const details: ApiErrorDetail[] = error.issues.map((issue) => ({
      path: issue.path.map(String).join(".") || "body",
      message: issue.message,
    }));
    return {
      status: API_ERROR_CODES.VALIDATION_ERROR,
      body: {
        error: {
          code: "VALIDATION_ERROR",
          message: "Os dados enviados são inválidos.",
          details,
          requestId,
        },
      },
    };
  }

  return {
    status: API_ERROR_CODES.INTERNAL_ERROR,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "Ocorreu um erro interno. Tente novamente em instantes.",
        requestId,
      },
    },
  };
}

export function errorResponse(
  error: unknown,
  requestId: string = createRequestId(),
): NextResponse<ApiErrorEnvelope> {
  const { status, body } = toApiErrorPayload(error, requestId);

  if (status >= 500) {
    console.error(
      JSON.stringify({
        event: "api.error",
        level: "error",
        entryPoint: "http",
        requestId,
        code: body.error.code,
        errorName: error instanceof Error ? error.name : "UnknownError",
        timestamp: new Date().toISOString(),
      }),
    );
  }

  const extraHeaders =
    error instanceof AppApiError && error.extraHeaders
      ? error.extraHeaders
      : undefined;

  return NextResponse.json(body, {
    status,
    headers: {
      "X-Request-Id": requestId,
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}
