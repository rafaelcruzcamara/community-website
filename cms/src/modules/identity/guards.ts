import { headers } from "next/headers";
import { AppApiError } from "@/lib/api-error";
import { getAuth } from "@/lib/auth";
import { UserRoleSchema, type UserRole } from "./validation";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

export interface AuthenticatedSession {
  sessionId: string;
  expiresAt: Date;
  user: AuthenticatedUser;
}

export type SessionResolver = (
  requestHeaders: Headers,
) => Promise<{
  session?: { id?: unknown; expiresAt?: unknown };
  user?: {
    id?: unknown;
    email?: unknown;
    name?: unknown;
    role?: unknown;
    isActive?: unknown;
  };
} | null>;

async function defaultSessionResolver(
  requestHeaders: Headers,
): Promise<Awaited<ReturnType<SessionResolver>>> {
  const auth = getAuth();
  return auth.api.getSession({ headers: requestHeaders });
}

export async function requireSession(
  requestHeaders?: Headers,
  resolver: SessionResolver = defaultSessionResolver,
): Promise<AuthenticatedSession> {
  const effectiveHeaders = requestHeaders ?? (await headers());

  let raw: Awaited<ReturnType<SessionResolver>>;
  try {
    raw = await resolver(effectiveHeaders);
  } catch (error) {
    // Fail-closed: qualquer falha no provedor de sessão nega acesso.
    throw new AppApiError(
      "UNAUTHENTICATED",
      "Sessão indisponível. Faça login para continuar.",
      undefined,
      { cause: error },
    );
  }

  if (!raw?.session || !raw?.user) {
    throw new AppApiError("UNAUTHENTICATED", "Faça login para continuar.");
  }

  const userId = typeof raw.user.id === "string" ? raw.user.id : "";
  const email = typeof raw.user.email === "string" ? raw.user.email : "";
  const name = typeof raw.user.name === "string" ? raw.user.name : "";
  const sessionId = typeof raw.session.id === "string" ? raw.session.id : "";
  const parsedRole = UserRoleSchema.safeParse(raw.user.role);
  const isActive = raw.user.isActive === true;

  if (!userId || !email || !sessionId) {
    throw new AppApiError("UNAUTHENTICATED", "Faça login para continuar.");
  }

  if (!parsedRole.success || !isActive) {
    throw new AppApiError(
      "FORBIDDEN",
      "Esta conta não possui acesso ativo ao painel.",
    );
  }

  const expiresAt =
    raw.session.expiresAt instanceof Date
      ? raw.session.expiresAt
      : new Date(String(raw.session.expiresAt ?? ""));

  return {
    sessionId,
    expiresAt,
    user: {
      id: userId,
      email,
      name,
      role: parsedRole.data,
      isActive,
    },
  };
}

export async function requireRole(
  allowed: UserRole | readonly UserRole[],
  requestHeaders?: Headers,
  resolver: SessionResolver = defaultSessionResolver,
): Promise<AuthenticatedSession> {
  const session = await requireSession(requestHeaders, resolver);
  const allowedList = Array.isArray(allowed) ? allowed : [allowed];

  if (!allowedList.includes(session.user.role)) {
    throw new AppApiError(
      "FORBIDDEN",
      "Você não tem permissão para realizar esta ação.",
    );
  }

  return session;
}
