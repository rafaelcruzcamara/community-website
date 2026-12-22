import { Resend } from "resend";
import { AppApiError } from "@/lib/api-error";
import type { UserRole } from "./validation";

export interface SendInvitationEmailInput {
  to: string;
  role: UserRole;
  inviteUrl: string;
  expiresAt: Date;
}

export type InvitationEmailSender = (
  input: SendInvitationEmailInput,
) => Promise<void>;

function roleLabelPt(role: UserRole): string {
  return role === "owner" ? "Responsável (Acesso completo)" : "Editor";
}

function escapeHtmlText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export const sendInvitationEmail: InvitationEmailSender = async (input) => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== "production") {
      // Fallback exclusivamente local em desenvolvimento — nunca em produção.
      console.info(
        JSON.stringify({
          event: "dev.invite_fallback",
          to: input.to,
          role: input.role,
          inviteUrl: input.inviteUrl,
          expiresAt: input.expiresAt.toISOString(),
        }),
      );
      return;
    }

    throw new AppApiError(
      "INTERNAL_ERROR",
      "Serviço de e-mail não configurado para envio de convites.",
    );
  }

  const resend = new Resend(apiKey);
  const safeRole = escapeHtmlText(roleLabelPt(input.role));
  const safeUrl = escapeHtmlText(input.inviteUrl);
  const expiresLabel = input.expiresAt.toLocaleString("pt-BR", {
    timeZone: "America/Cuiaba",
    dateStyle: "short",
    timeStyle: "short",
  });

  const { error } = await resend.emails.send({
    from,
    to: input.to,
    subject: "Convite para o Painel Editorial — Missão Servos",
    text: [
      "Você recebeu um convite para acessar o Painel Editorial da Missão Servos do Espírito Santo.",
      `Perfil: ${roleLabelPt(input.role)}`,
      `Acesse o link para criar sua senha (válido até ${expiresLabel}):`,
      input.inviteUrl,
    ].join("\n\n"),
    html: `<p>Você recebeu um convite para acessar o <strong>Painel Editorial da Missão Servos do Espírito Santo</strong>.</p><p><strong>Perfil:</strong> ${safeRole}</p><p><a href="${safeUrl}">Aceitar convite e criar minha senha</a></p><p>Este link expira em ${escapeHtmlText(expiresLabel)} (horário de Mato Grosso).</p>`,
  });

  if (error) {
    throw new AppApiError(
      "INTERNAL_ERROR",
      "Não foi possível enviar o e-mail de convite agora.",
      undefined,
      { cause: error },
    );
  }
};
