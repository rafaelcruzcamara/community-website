"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogOut,
  MailPlus,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { authClient } from "@/lib/auth-client";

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
  const router = useRouter();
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
            "Não foi possível carregar os dados da equipe agora.",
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
        message:
          "Erro de conexão ao consultar a equipe. Verifique sua internet e tente novamente.",
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadTeam(controller.signal);
    return () => controller.abort();
  }, [loadTeam]);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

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
      setInviteError("Erro de conexão ao enviar convite. Tente novamente.");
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
        message: "Erro de conexão ao salvar alteração. Tente novamente.",
      });
    } finally {
      setProcessingAction(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[var(--accent-on-light)] hover:underline"
          >
            <ArrowLeft className="size-4" />
            Voltar ao início
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
            Equipe e convites
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
            Gerencie quem pode editar rascunhos, publicar alterações e
            administrar o painel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {state.status === "ready" && (
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button className="min-h-[44px] font-semibold">
                  <MailPlus className="size-4" />
                  Convidar membro
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Enviar convite de acesso</DialogTitle>
                  <DialogDescription>
                    A pessoa receberá um link de uso único válido por 72 horas
                    para criar a própria senha.
                  </DialogDescription>
                </DialogHeader>

                <form
                  onSubmit={handleSendInvite}
                  noValidate
                  className="flex flex-col gap-4"
                >
                  {inviteError && (
                    <Alert variant="destructive">
                      <AlertCircle />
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
                      className="min-h-[44px] bg-[var(--white)]"
                      required
                      disabled={sendingInvite}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="new-invite-role">Perfil de acesso</Label>
                    <select
                      id="new-invite-role"
                      value={inviteRole}
                      onChange={(event) =>
                        setInviteRole(
                          event.target.value === "owner" ? "owner" : "editor",
                        )
                      }
                      disabled={sendingInvite}
                      className="min-h-[44px] w-full rounded-[5px] border border-input bg-[var(--white)] px-3 py-2 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
                    >
                      <option value="editor">
                        Editor (edita conteúdos, mídia, anúncios e eventos)
                      </option>
                      <option value="owner">
                        Responsável (acesso completo, equipe e publicações)
                      </option>
                    </select>
                  </div>

                  <DialogFooter className="mt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setInviteOpen(false)}
                      disabled={sendingInvite}
                      className="min-h-[44px]"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={sendingInvite}
                      className="min-h-[44px] font-semibold"
                    >
                      {sendingInvite && <Loader2 className="animate-spin" />}
                      {sendingInvite ? "Enviando..." : "Enviar convite"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleSignOut}
            className="min-h-[44px]"
          >
            <LogOut className="size-4" />
            Sair
          </Button>
        </div>
      </header>

      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "destructive" : "default"}
          className={
            feedback.type === "success"
              ? "border-[var(--border-light)] bg-[var(--success-bg)] text-[var(--success)]"
              : undefined
          }
        >
          {feedback.type === "success" ? <CheckCircle2 /> : <AlertCircle />}
          <AlertTitle>
            {feedback.type === "success" ? "Atualização concluída" : "Atenção"}
          </AlertTitle>
          <AlertDescription className="text-[var(--text-soft)]">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {state.status === "loading" && (
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      )}

      {state.status === "unauthenticated" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert>
              <AlertCircle />
              <AlertTitle>Sessão necessária</AlertTitle>
              <AlertDescription>
                Faça login com uma conta de responsável para gerenciar a equipe.
              </AlertDescription>
            </Alert>
            <Button asChild className="min-h-[44px] font-semibold">
              <Link href="/login">Ir para o login</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "forbidden" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Acesso restrito</AlertTitle>
              <AlertDescription>
                Somente o responsável pela Missão pode visualizar membros e
                enviar convites.
              </AlertDescription>
            </Alert>
            <Button asChild variant="outline" className="min-h-[44px]">
              <Link href="/">Voltar ao painel</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "error" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Falha ao carregar equipe</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadTeam()}
              className="min-h-[44px]"
            >
              <RefreshCw className="size-4" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>
                Membros cadastrados{" "}
                <span className="tabular-nums text-[var(--muted)]">
                  ({state.members.length})
                </span>
              </CardTitle>
              <CardDescription>
                Contas registradas com acesso ao Painel Editorial.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {state.members.length === 0 ? (
                <div className="flex flex-col items-start gap-3 py-4">
                  <p className="text-sm text-[var(--text-soft)]">
                    Nenhum membro cadastrado ainda.
                  </p>
                  <Button
                    type="button"
                    onClick={() => setInviteOpen(true)}
                    className="min-h-[44px]"
                  >
                    Convidar primeiro membro
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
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
                        <TableCell className="font-medium text-[var(--black)]">
                          {member.name}
                        </TableCell>
                        <TableCell className="text-[var(--text-soft)]">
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
                            variant="outline"
                            className={
                              member.isActive
                                ? "border-[var(--border-strong)] text-[var(--success)]"
                                : "border-[var(--border-strong)] text-[var(--danger)]"
                            }
                          >
                            {member.isActive ? "Ativo" : "Desativado"}
                          </Badge>
                        </TableCell>
                        <TableCell className="tabular-nums text-[var(--muted)]">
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
                            className="min-h-[36px]"
                          >
                            {member.isActive ? "Desativar" : "Reativar"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Convites pendentes{" "}
                <span className="tabular-nums text-[var(--muted)]">
                  ({state.invitations.length})
                </span>
              </CardTitle>
              <CardDescription>
                Links enviados que ainda não foram aceitos nem expiraram.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {state.invitations.length === 0 ? (
                <p className="py-2 text-sm text-[var(--text-soft)]">
                  Nenhum convite pendente no momento.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>E-mail</TableHead>
                      <TableHead>Perfil</TableHead>
                      <TableHead>Expira em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {state.invitations.map((invite) => (
                      <TableRow key={invite.id}>
                        <TableCell className="font-medium text-[var(--black)]">
                          {invite.email}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {formatRole(invite.role)}
                          </Badge>
                        </TableCell>
                        <TableCell className="tabular-nums text-[var(--muted)]">
                          {formatDate(invite.expiresAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setConfirmAction({
                                kind: "revoke",
                                invitation: invite,
                              })
                            }
                            className="min-h-[36px] text-[var(--danger)]"
                          >
                            Revogar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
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
                ? `Revogar convite de ${confirmAction.invitation.email}`
                : confirmAction?.member.isActive
                  ? `Desativar acesso de ${confirmAction.member.name}`
                  : `Reativar acesso de ${confirmAction?.member.name ?? ""}`}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.kind === "revoke"
                ? "O link enviado deixará de funcionar imediatamente e não poderá ser usado para criar conta."
                : confirmAction?.member.isActive
                  ? "As sessões abertas desta pessoa serão encerradas imediatamente e ela não poderá entrar até ser reativada."
                  : "A pessoa voltará a conseguir entrar no painel com sua senha atual."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmAction(null)}
              disabled={processingAction}
              className="min-h-[44px]"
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
              className="min-h-[44px]"
            >
              {processingAction && <Loader2 className="animate-spin" />}
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
