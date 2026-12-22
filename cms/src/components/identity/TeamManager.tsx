"use client";

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MailPlus,
  RefreshCw,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { GlassIcon } from "@/components/ui/glass-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: "owner" | "editor";
  isActive: boolean;
  createdAt: string;
}

interface PendingInvitation {
  id: string;
  email: string;
  role: "owner" | "editor";
  expiresAt: string;
  createdAt: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      members: TeamMember[];
      invitations: PendingInvitation[];
    };

type ConfirmAction =
  | { kind: "revoke"; invitation: PendingInvitation }
  | { kind: "toggle-active"; member: TeamMember };

function formatRole(role: "owner" | "editor"): string {
  return role === "owner" ? "Responsável" : "Editor";
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" });
}

export function TeamManager() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "owner">("editor");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [sendingInvite, setSendingInvite] = useState(false);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );
  const [processingAction, setProcessingAction] = useState(false);

  const loadTeam = useCallback(async (signal?: AbortSignal) => {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/v1/admin/users", {
        signal,
        cache: "no-store",
      });

      if (response.status === 401) {
        setState({ status: "unauthenticated" });
        return;
      }
      if (response.status === 403) {
        setState({ status: "forbidden" });
        return;
      }

      const payload = (await response.json()) as {
        members?: TeamMember[];
        invitations?: PendingInvitation[];
        error?: { message?: string };
      };

      if (!response.ok || !payload.members || !payload.invitations) {
        setState({
          status: "error",
          message:
            payload.error?.message ??
            "Não foi possível carregar os dados da equipe.",
        });
        return;
      }

      setState({
        status: "ready",
        members: payload.members,
        invitations: payload.invitations,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setState({
        status: "error",
        message: "Erro de conexão ao consultar a equipe.",
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadTeam(controller.signal);
    return () => controller.abort();
  }, [loadTeam]);

  async function handleSendInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviteError(null);

    const normalizedEmail = inviteEmail.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      setInviteError("Informe um e-mail válido.");
      return;
    }

    setSendingInvite(true);
    try {
      const response = await fetch("/api/v1/admin/users/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, role: inviteRole }),
      });

      const payload = (await response.json()) as {
        invitation?: PendingInvitation;
        error?: { message?: string };
      };

      if (!response.ok || !payload.invitation) {
        setInviteError(
          payload.error?.message ?? "Não foi possível enviar o convite.",
        );
        return;
      }

      setInviteOpen(false);
      setInviteEmail("");
      setInviteRole("editor");
      setFeedback({
        type: "success",
        message: `Convite enviado para ${payload.invitation.email}.`,
      });
      await loadTeam();
    } catch {
      setInviteError("Erro de conexão ao enviar convite.");
    } finally {
      setSendingInvite(false);
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return;
    setProcessingAction(true);
    setFeedback(null);

    try {
      if (confirmAction.kind === "revoke") {
        const response = await fetch(
          `/api/v1/admin/users/invitations/${encodeURIComponent(confirmAction.invitation.id)}`,
          { method: "DELETE" },
        );
        if (!response.ok) {
          const payload = (await response.json()) as {
            error?: { message?: string };
          };
          setFeedback({
            type: "error",
            message:
              payload.error?.message ?? "Não foi possível revogar o convite.",
          });
          return;
        }
        setFeedback({
          type: "success",
          message: `Convite para ${confirmAction.invitation.email} revogado.`,
        });
      } else {
        const nextActive = !confirmAction.member.isActive;
        const response = await fetch(
          `/api/v1/admin/users/${encodeURIComponent(confirmAction.member.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive: nextActive }),
          },
        );
        if (!response.ok) {
          const payload = (await response.json()) as {
            error?: { message?: string };
          };
          setFeedback({
            type: "error",
            message:
              payload.error?.message ??
              "Não foi possível atualizar o status do membro.",
          });
          return;
        }
        setFeedback({
          type: "success",
          message: nextActive
            ? `Acesso reativado para ${confirmAction.member.name}.`
            : `Acesso desativado para ${confirmAction.member.name}.`,
        });
      }

      setConfirmAction(null);
      await loadTeam();
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao salvar alteração.",
      });
    } finally {
      setProcessingAction(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon icon={Users} tone="emerald" size="md" />
          <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Equipe
          </h1>
        </div>

        {state.status === "ready" && (
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button>
                <MailPlus className="size-4" aria-hidden="true" />
                Convidar membro
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Enviar convite</DialogTitle>
                <DialogDescription>
                  Link de uso único válido por 72 horas.
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={handleSendInvite}
                noValidate
                className="flex flex-col gap-4"
              >
                {inviteError && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>Erro ao enviar</AlertTitle>
                    <AlertDescription>{inviteError}</AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-col gap-2">
                  <Label htmlFor="new-invite-email">E-mail</Label>
                  <Input
                    id="new-invite-email"
                    type="email"
                    placeholder="colaborador@servosdoespiritosanto.com"
                    value={inviteEmail}
                    onChange={(event) => {
                      setInviteEmail(event.target.value);
                      if (inviteError) setInviteError(null);
                    }}
                    required
                    disabled={sendingInvite}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="new-invite-role">Perfil</Label>
                  <select
                    id="new-invite-role"
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(
                        event.target.value === "owner" ? "owner" : "editor",
                      )
                    }
                    disabled={sendingInvite}
                    className="h-10 w-full rounded-[10px] border border-white/10 bg-[#101014] px-3 text-sm text-foreground outline-none focus-visible:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25"
                  >
                    <option value="editor">Editor</option>
                    <option value="owner">Responsável</option>
                  </select>
                </div>

                <DialogFooter className="mt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setInviteOpen(false)}
                    disabled={sendingInvite}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={sendingInvite}>
                    {sendingInvite && (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    )}
                    {sendingInvite ? "Enviando..." : "Enviar convite"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </header>

      {feedback && (
        <Alert floating key={feedback.message} variant={feedback.type === "error" ? "destructive" : "success"}>
          {feedback.type === "success" ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <AlertCircle aria-hidden="true" />
          )}
          <AlertTitle>
            {feedback.type === "success" ? "Concluído" : "Atenção"}
          </AlertTitle>
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}

      {state.status === "loading" && (
        <Card className="p-6">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </Card>
      )}

      {state.status === "unauthenticated" && (
        <Card className="items-start p-6">
          <p className="text-sm text-[#9e9ea9]">Faça login para continuar.</p>
          <Button asChild>
            <Link href="/login">Ir para o login</Link>
          </Button>
        </Card>
      )}

      {state.status === "forbidden" && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Acesso restrito</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Somente responsáveis gerenciam a equipe.</span>
            <Button asChild variant="outline" size="sm">
              <Link href="/">Voltar</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Falha ao carregar equipe</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadTeam()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && (
        <div className="flex flex-col gap-5">
          <Card className="overflow-hidden py-0">
            <CardHeader className="border-b border-white/[0.06] py-4">
              <CardTitle className="text-base">
                Membros{" "}
                <span className="font-normal text-[#8d8d98] tabular-nums">
                  ({state.members.length})
                </span>
              </CardTitle>
            </CardHeader>
            {state.members.length === 0 ? (
              <CardContent className="py-10 text-sm text-[#9e9ea9]">
                Nenhum membro cadastrado.
              </CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Perfil</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Desde</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.members.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium text-[#f4f4f6]">
                        {member.name}
                      </TableCell>
                      <TableCell className="text-[#9e9ea9]">
                        {member.email}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            member.role === "owner" ? "default" : "secondary"
                          }
                        >
                          {formatRole(member.role)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={member.isActive ? "success" : "destructive"}
                        >
                          {member.isActive ? "Ativo" : "Desativado"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-[#8d8d98] tabular-nums">
                        {formatDate(member.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setConfirmAction({
                              kind: "toggle-active",
                              member,
                            })
                          }
                        >
                          {member.isActive ? "Desativar" : "Reativar"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>

          <Card className="overflow-hidden py-0">
            <CardHeader className="border-b border-white/[0.06] py-4">
              <CardTitle className="text-base">
                Convites pendentes{" "}
                <span className="font-normal text-[#8d8d98] tabular-nums">
                  ({state.invitations.length})
                </span>
              </CardTitle>
            </CardHeader>
            {state.invitations.length === 0 ? (
              <CardContent className="py-8 text-sm text-[#9e9ea9]">
                Nenhum convite pendente.
              </CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>E-mail</TableHead>
                    <TableHead>Perfil</TableHead>
                    <TableHead>Expira em</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.invitations.map((invite) => (
                    <TableRow key={invite.id}>
                      <TableCell className="font-medium text-[#f4f4f6]">
                        {invite.email}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {formatRole(invite.role)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-[#8d8d98] tabular-nums">
                        {formatDate(invite.expiresAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setConfirmAction({
                              kind: "revoke",
                              invitation: invite,
                            })
                          }
                        >
                          Revogar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      )}

      <Dialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open && !processingAction) setConfirmAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.kind === "revoke"
                ? `Revogar ${confirmAction.invitation.email}`
                : confirmAction?.member.isActive
                  ? `Desativar ${confirmAction.member.name}`
                  : `Reativar ${confirmAction?.member.name ?? ""}`}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.kind === "revoke"
                ? "O link deixará de funcionar imediatamente."
                : confirmAction?.member.isActive
                  ? "As sessões abertas serão encerradas imediatamente."
                  : "O acesso será restaurado com a senha atual."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmAction(null)}
              disabled={processingAction}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant={
                confirmAction?.kind === "revoke" ||
                confirmAction?.member.isActive
                  ? "destructive"
                  : "default"
              }
              onClick={() => void handleConfirmAction()}
              disabled={processingAction}
            >
              {processingAction && (
                <Loader2 className="animate-spin" aria-hidden="true" />
              )}
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
