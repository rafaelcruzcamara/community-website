import { hashPassword } from "better-auth/crypto";
import { and, count, desc, eq, gt, isNull, ne, sql } from "drizzle-orm";
import type { CmsDatabase } from "@/db";
import {
  accounts,
  auditLogs,
  invitations,
  sessions,
  users,
} from "@/db/schema";
import { AppApiError } from "@/lib/api-error";
import { sendInvitationEmail, type InvitationEmailSender } from "./email";
import { generateInviteToken, hashInviteToken } from "./tokens";
import { InviteTokenParamSchema, type UserRole } from "./validation";

const INVITATION_TTL_MS = 72 * 60 * 60 * 1000;

export interface TeamMemberView {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface PendingInvitationView {
  id: string;
  email: string;
  role: UserRole;
  expiresAt: string;
  createdAt: string;
}

export interface TeamOverviewView {
  members: TeamMemberView[];
  invitations: PendingInvitationView[];
}

export interface InvitationPreviewView {
  email: string;
  role: UserRole;
  expiresAt: string;
}

function asRole(value: string): UserRole {
  return value === "owner" ? "owner" : "editor";
}

export async function listTeamAndInvitations(
  db: CmsDatabase,
): Promise<TeamOverviewView> {
  const now = new Date();
  const [memberRows, inviteRows] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt)),
    db
      .select({
        id: invitations.id,
        email: invitations.email,
        role: invitations.role,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .where(
        and(
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
          gt(invitations.expiresAt, now),
        ),
      )
      .orderBy(desc(invitations.createdAt)),
  ]);

  return {
    members: memberRows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      role: asRole(row.role),
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
    })),
    invitations: inviteRows.map((row) => ({
      id: row.id,
      email: row.email,
      role: asRole(row.role),
      expiresAt: row.expiresAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function createInvitation(
  db: CmsDatabase,
  input: {
    email: string;
    role: UserRole;
    actorId: string;
    requestId: string;
    baseUrl: string;
  },
  emailSender: InvitationEmailSender = sendInvitationEmail,
): Promise<PendingInvitationView> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const rawToken = generateInviteToken();
  const tokenHash = hashInviteToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_MS);

  const created = await db.transaction(async (tx) => {
    const [existingUser] = await tx
      .select({
        id: users.id,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingUser && existingUser.isActive) {
      const [existingCredential] = await tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(
          and(
            eq(accounts.userId, existingUser.id),
            eq(accounts.providerId, "credential"),
          ),
        )
        .limit(1);

      if (existingCredential) {
        throw new AppApiError(
          "CONFLICT",
          "Já existe um membro ativo com este e-mail.",
        );
      }
    }

    // Revoga convites pendentes anteriores do mesmo e-mail para manter um único link válido.
    await tx
      .update(invitations)
      .set({ revokedAt: now })
      .where(
        and(
          eq(invitations.email, normalizedEmail),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
        ),
      );

    const [inserted] = await tx
      .insert(invitations)
      .values({
        email: normalizedEmail,
        role: input.role,
        tokenHash,
        invitedBy: input.actorId,
        expiresAt,
      })
      .returning({
        id: invitations.id,
        email: invitations.email,
        role: invitations.role,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      });

    if (!inserted) {
      throw new AppApiError(
        "INTERNAL_ERROR",
        "Não foi possível registrar o convite.",
      );
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "invitation.create",
      entityType: "user",
      entityId: inserted.id,
      requestId: input.requestId,
      metadata: {
        role: input.role,
      },
    });

    return inserted;
  });

  // Envio de e-mail fora da transação SQL (evita segurar locks durante I/O externo).
  // Em caso de falha no envio, revoga o convite criado para não deixar registro órfão.
  const inviteUrl = new URL(
    `/convite/${rawToken}`,
    input.baseUrl,
  ).toString();

  try {
    await emailSender({
      to: normalizedEmail,
      role: input.role,
      inviteUrl,
      expiresAt,
    });
  } catch (error) {
    await db
      .update(invitations)
      .set({ revokedAt: new Date() })
      .where(eq(invitations.id, created.id));
    throw error;
  }

  return {
    id: created.id,
    email: created.email,
    role: asRole(created.role),
    expiresAt: created.expiresAt.toISOString(),
    createdAt: created.createdAt.toISOString(),
  };
}

export async function revokeInvitation(
  db: CmsDatabase,
  input: {
    invitationId: string;
    actorId: string;
    requestId: string;
  },
): Promise<void> {
  const now = new Date();

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(invitations)
      .set({ revokedAt: now })
      .where(
        and(
          eq(invitations.id, input.invitationId),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
        ),
      )
      .returning({ id: invitations.id });

    if (!updated) {
      throw new AppApiError(
        "NOT_FOUND",
        "Convite não encontrado ou já encerrado.",
      );
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "invitation.revoke",
      entityType: "user",
      entityId: updated.id,
      requestId: input.requestId,
      metadata: {},
    });
  });
}

export async function updateTeamMember(
  db: CmsDatabase,
  input: {
    targetUserId: string;
    role?: UserRole;
    isActive?: boolean;
    actorId: string;
    requestId: string;
  },
): Promise<TeamMemberView> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, input.targetUserId))
      .limit(1);

    if (!target) {
      throw new AppApiError("NOT_FOUND", "Membro da equipe não encontrado.");
    }

    const nextRole = input.role ?? asRole(target.role);
    const nextIsActive = input.isActive ?? target.isActive;

    if (
      target.id === input.actorId &&
      (nextRole !== asRole(target.role) || !nextIsActive)
    ) {
      throw new AppApiError(
        "CONFLICT",
        "Você não pode alterar seu próprio papel ou desativar sua própria conta.",
      );
    }

    const losingOwnerPower =
      target.role === "owner" &&
      target.isActive &&
      (nextRole !== "owner" || !nextIsActive);

    if (losingOwnerPower) {
      if (typeof (tx as { execute?: unknown }).execute === "function") {
        await tx.execute(
          sql`SELECT id FROM users WHERE role = 'owner' AND is_active = true FOR UPDATE`,
        );
      }

      const [otherOwners] = await tx
        .select({ total: count() })
        .from(users)
        .where(
          and(
            eq(users.role, "owner"),
            eq(users.isActive, true),
            ne(users.id, target.id),
          ),
        );

      if ((otherOwners?.total ?? 0) === 0) {
        throw new AppApiError(
          "CONFLICT",
          "Não é possível remover ou desativar o último responsável ativo do painel.",
        );
      }
    }

    const [updated] = await tx
      .update(users)
      .set({
        role: nextRole,
        isActive: nextIsActive,
      })
      .where(eq(users.id, target.id))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      });

    if (!updated) {
      throw new AppApiError(
        "INTERNAL_ERROR",
        "Não foi possível atualizar o membro.",
      );
    }

    if (!nextIsActive) {
      await tx.delete(sessions).where(eq(sessions.userId, target.id));
    }

    await tx.insert(auditLogs).values({
      actorId: input.actorId,
      action: "user.update",
      entityType: "user",
      entityId: updated.id,
      requestId: input.requestId,
      metadata: {
        role: nextRole,
        isActive: nextIsActive,
      },
    });

    return {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: asRole(updated.role),
      isActive: updated.isActive,
      createdAt: updated.createdAt.toISOString(),
    };
  });
}

export async function getInvitationPreview(
  db: CmsDatabase,
  rawToken: string,
): Promise<InvitationPreviewView> {
  const parsedToken = InviteTokenParamSchema.safeParse(rawToken);
  if (!parsedToken.success) {
    throw new AppApiError("NOT_FOUND", "Convite inválido ou expirado.");
  }

  const tokenHash = hashInviteToken(parsedToken.data);
  const now = new Date();

  const [invite] = await db
    .select({
      email: invitations.email,
      role: invitations.role,
      expiresAt: invitations.expiresAt,
    })
    .from(invitations)
    .where(
      and(
        eq(invitations.tokenHash, tokenHash),
        isNull(invitations.acceptedAt),
        isNull(invitations.revokedAt),
        gt(invitations.expiresAt, now),
      ),
    )
    .limit(1);

  if (!invite) {
    throw new AppApiError("NOT_FOUND", "Convite inválido ou expirado.");
  }

  return {
    email: invite.email,
    role: asRole(invite.role),
    expiresAt: invite.expiresAt.toISOString(),
  };
}

export async function acceptInvitation(
  db: CmsDatabase,
  input: {
    rawToken: string;
    name: string;
    password: string;
    requestId: string;
  },
): Promise<TeamMemberView> {
  const parsedToken = InviteTokenParamSchema.safeParse(input.rawToken);
  if (!parsedToken.success) {
    throw new AppApiError("NOT_FOUND", "Convite inválido ou expirado.");
  }

  const tokenHash = hashInviteToken(parsedToken.data);
  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  return db.transaction(async (tx) => {
    // Consumo atômico (anti-race): apenas 1 requisição consegue aceitar o convite.
    const [consumed] = await tx
      .update(invitations)
      .set({ acceptedAt: now })
      .where(
        and(
          eq(invitations.tokenHash, tokenHash),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
          gt(invitations.expiresAt, now),
        ),
      )
      .returning({
        id: invitations.id,
        email: invitations.email,
        role: invitations.role,
      });

    if (!consumed) {
      throw new AppApiError("NOT_FOUND", "Convite inválido ou expirado.");
    }

    const email = consumed.email.trim().toLowerCase();
    const role = asRole(consumed.role);

    const [existingUser] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    let savedUser:
      | {
          id: string;
          email: string;
          name: string;
          role: string;
          isActive: boolean;
          createdAt: Date;
        }
      | undefined;

    if (existingUser) {
      const [updatedUser] = await tx
        .update(users)
        .set({
          name: input.name.trim(),
          role,
          emailVerified: true,
          isActive: true,
        })
        .where(eq(users.id, existingUser.id))
        .returning({
          id: users.id,
          email: users.email,
          name: users.name,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
        });
      savedUser = updatedUser;
    } else {
      const [insertedUser] = await tx
        .insert(users)
        .values({
          email,
          name: input.name.trim(),
          role,
          emailVerified: true,
          isActive: true,
        })
        .returning({
          id: users.id,
          email: users.email,
          name: users.name,
          role: users.role,
          isActive: users.isActive,
          createdAt: users.createdAt,
        });
      savedUser = insertedUser;
    }

    if (!savedUser) {
      throw new AppApiError(
        "INTERNAL_ERROR",
        "Não foi possível concluir o cadastro do usuário.",
      );
    }

    const [existingAccount] = await tx
      .select({ id: accounts.id })
      .from(accounts)
      .where(
        and(
          eq(accounts.userId, savedUser.id),
          eq(accounts.providerId, "credential"),
        ),
      )
      .limit(1);

    if (existingAccount) {
      await tx
        .update(accounts)
        .set({ password: passwordHash, accountId: savedUser.id })
        .where(eq(accounts.id, existingAccount.id));
    } else {
      await tx.insert(accounts).values({
        accountId: savedUser.id,
        providerId: "credential",
        userId: savedUser.id,
        password: passwordHash,
      });
    }

    await tx.insert(auditLogs).values({
      actorId: savedUser.id,
      action: "invitation.accept",
      entityType: "user",
      entityId: savedUser.id,
      requestId: input.requestId,
      metadata: {
        invitationId: consumed.id,
        role,
      },
    });

    return {
      id: savedUser.id,
      email: savedUser.email,
      name: savedUser.name,
      role: asRole(savedUser.role),
      isActive: savedUser.isActive,
      createdAt: savedUser.createdAt.toISOString(),
    };
  });
}
