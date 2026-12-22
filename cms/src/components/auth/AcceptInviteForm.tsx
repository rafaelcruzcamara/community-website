"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

interface InvitationPreview {
  email: string;
  role: "owner" | "editor";
  expiresAt: string;
}

type PreviewState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; invitation: InvitationPreview }
  | { status: "success"; email: string };

interface AcceptInviteFormProps {
  token: string;
}

function formatRole(role: "owner" | "editor"): string {
  return role === "owner" ? "Responsável" : "Editor";
}

function formatExpiration(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("pt-BR", {
    timeZone: "America/Cuiaba",
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function AcceptInviteForm({ token }: AcceptInviteFormProps) {
  const [state, setState] = useState<PreviewState>({ status: "loading" });
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPreview() {
      setState({ status: "loading" });
      try {
        const response = await fetch(
          `/api/v1/public/invitations/${encodeURIComponent(token)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const payload = (await response.json()) as {
          invitation?: InvitationPreview;
          error?: { message?: string };
        };

        if (!response.ok || !payload.invitation) {
          setState({
            status: "error",
            message:
              payload.error?.message ??
              "Este link de convite é inválido ou já expirou. Solicite um novo convite ao responsável.",
          });
          return;
        }

        setState({ status: "ready", invitation: payload.invitation });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({
          status: "error",
          message:
            "Não foi possível verificar o convite agora. Tente recarregar a página.",
        });
      }
    }

    void loadPreview();
    return () => controller.abort();
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError("Informe seu nome completo (mínimo 2 caracteres).");
      return;
    }
    if (password.length < 10) {
      setFormError("A senha deve ter pelo menos 10 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("As senhas digitadas não coincidem.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/v1/public/invitations/${encodeURIComponent(token)}/accept`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), password }),
        },
      );
      const payload = (await response.json()) as {
        member?: { email: string };
        error?: { message?: string };
      };

      if (!response.ok || !payload.member) {
        setFormError(
          payload.error?.message ??
            "Não foi possível concluir seu acesso. Verifique os dados ou peça um novo convite.",
        );
        return;
      }

      setState({ status: "success", email: payload.member.email });
    } catch {
      setFormError(
        "Erro de conexão ao salvar seu cadastro. Tente novamente em instantes.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (state.status === "loading") {
    return (
      <Card>
        <CardContent className="flex flex-col gap-5">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (state.status === "error") {
    return (
      <Card>
        <CardContent className="flex flex-col gap-5">
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Convite indisponível</AlertTitle>
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
          <Button asChild variant="outline" className="min-h-[44px] w-full">
            <Link href="/login">Ir para a tela de entrada</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (state.status === "success") {
    return (
      <Card>
        <CardContent className="flex flex-col gap-5">
          <Alert className="border-[var(--border-light)] bg-[var(--success-bg)] text-[var(--success)]">
            <CheckCircle2 />
            <AlertTitle>Acesso ativado</AlertTitle>
            <AlertDescription className="text-[var(--text-soft)]">
              Sua conta ({state.email}) está pronta. Entre agora com seu e-mail
              e a senha que você acabou de criar.
            </AlertDescription>
          </Alert>
          <Button asChild className="min-h-[44px] w-full font-semibold">
            <Link href="/login">Entrar no painel</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--black)]">
                {state.invitation.email}
              </p>
              <Badge variant="outline" className="border-[var(--border-strong)]">
                {formatRole(state.invitation.role)}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs tabular-nums text-[var(--muted)]">
              Válido até {formatExpiration(state.invitation.expiresAt)} (MT)
            </p>
          </div>

          {formError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Confira os dados</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-name">Seu nome</Label>
            <Input
              id="invite-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (formError) setFormError(null);
              }}
              className="min-h-[44px] bg-[var(--white)]"
              required
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-password">Nova senha</Label>
            <Input
              id="invite-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo de 10 caracteres"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (formError) setFormError(null);
              }}
              className="min-h-[44px] bg-[var(--white)]"
              required
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-confirm-password">Confirmar senha</Label>
            <Input
              id="invite-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (formError) setFormError(null);
              }}
              className="min-h-[44px] bg-[var(--white)]"
              required
              disabled={submitting}
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full font-semibold"
          >
            {submitting && <Loader2 className="animate-spin" />}
            {submitting ? "Ativando acesso..." : "Criar senha e ativar acesso"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
