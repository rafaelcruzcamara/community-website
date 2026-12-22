import crypto from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { closeDb, getDb } from "../src/db";
import { auditLogs, invitations, users } from "../src/db/schema";
import { loadCmsEnvFile } from "../src/lib/load-env";
import {
  generateInviteToken,
  hashInviteToken,
} from "../src/modules/identity/tokens";

loadCmsEnvFile();

const INVITATION_TTL_MS = 72 * 60 * 60 * 1000;

async function main(): Promise<void> {
  const isProd = process.env.NODE_ENV === "production";
  const envEmail = process.env.OWNER_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  const envBaseUrl = process.env.BETTER_AUTH_URL?.trim();

  if (isProd && (!envEmail || !envBaseUrl)) {
    throw new Error(
      "OWNER_BOOTSTRAP_EMAIL e BETTER_AUTH_URL são obrigatórios em produção.",
    );
  }

  const ownerEmail = envEmail || "owner@servosdoespiritosanto.local";
  const baseUrl = (envBaseUrl || "http://localhost:3000").replace(/\/+$/, "");

  const db = getDb();
  const [owner] = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.email, ownerEmail))
    .limit(1);

  if (!owner) {
    throw new Error(
      `Usuário responsável (${ownerEmail}) não encontrado. Rode "npm --workspace=cms run db:seed" primeiro.`,
    );
  }

  if (owner.role !== "owner" || owner.isActive !== true) {
    throw new Error(
      `A conta ${ownerEmail} precisa ter role="owner" e estar ativa para gerar convite de bootstrap.`,
    );
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + INVITATION_TTL_MS);
  const rawToken = generateInviteToken();
  const tokenHash = hashInviteToken(rawToken);

  await db.transaction(async (tx) => {
    await tx
      .update(invitations)
      .set({ revokedAt: now })
      .where(
        and(
          eq(invitations.email, ownerEmail),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
        ),
      );

    const [created] = await tx
      .insert(invitations)
      .values({
        email: ownerEmail,
        role: "owner",
        tokenHash,
        invitedBy: owner.id,
        expiresAt,
      })
      .returning({ id: invitations.id });

    await tx.insert(auditLogs).values({
      actorId: owner.id,
      action: "invitation.bootstrap_owner",
      entityType: "invitation",
      entityId: created?.id ?? owner.id,
      requestId: `bootstrap-${crypto.randomUUID()}`,
      metadata: { role: "owner" },
    });
  });

  console.log("OWNER_INVITE_READY=OK");
  console.log(`EMAIL=${ownerEmail}`);
  console.log(`INVITE_URL=${baseUrl}/convite/${rawToken}`);
  console.log(`EXPIRES_AT=${expiresAt.toISOString()}`);
}

main()
  .catch((error: unknown) => {
    console.error(
      error instanceof Error ? error.message : "Erro ao gerar convite.",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
