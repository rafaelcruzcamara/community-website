"use client";

import {
  Calendar,
  FileText,
  History,
  Images,
  Megaphone,
  Plus,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminOverviewView } from "@/modules/publishing/service";

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; overview: AdminOverviewView };

interface ShortcutItem {
  href: string;
  title: string;
  description: string;
  icon: typeof Plus;
  ownerOnly?: boolean;
}

const SHORTCUTS: readonly ShortcutItem[] = [
  {
    href: "/eventos/novo",
    title: "Criar novo evento",
    description: "Cadastre retiros, datas, local e inscrições.",
    icon: Plus,
  },
  {
    href: "/anuncios",
    title: "Gerenciar anúncios",
    description: "Ligue ou oculte banners e ajuste a arte.",
    icon: Megaphone,
  },
  {
    href: "/paginas/home",
    title: "Editar Página Inicial",
    description: "Atualize carrossel, frentes, boletim e citação.",
    icon: FileText,
  },
  {
    href: "/historico",
    title: "Ver histórico",
    description: "Acompanhe publicações e registro de atividades.",
    icon: History,
  },
  {
    href: "/midia",
    title: "Biblioteca de mídia",
    description: "Envie fotos e vídeos MP4 verificados.",
    icon: Images,
  },
  {
    href: "/equipe",
    title: "Equipe e convites",
    description: "Gerencie responsáveis e editores do painel.",
    icon: Users,
    ownerOnly: true,
  },
];

function formatDateTimeCuiaba(iso: string | null): string {
  if (!iso) return "Nenhuma publicação registrada ainda";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Cuiaba",
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

const JOB_STATUS_LABEL = {
  triggered: "Publicação iniciada",
  queued: "Na fila",
  failed: "Falhou",
} as const;

export function DashboardView({
  userRole,
}: {
  userRole?: "owner" | "editor";
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const visibleShortcuts = SHORTCUTS.filter(
    (item) => !item.ownerOnly || userRole === "owner",
  );

  const loadOverview = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/v1/admin/overview", {
        cache: "no-store",
      });
      if (response.status === 401) {
        setState({ status: "unauthenticated" });
        return;
      }
      const payload = (await response.json().catch(() => null)) as {
        overview?: AdminOverviewView;
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.overview) {
        throw new Error(
          payload?.error?.message ?? "Não foi possível carregar o resumo.",
        );
      }

      setState({ status: "ready", overview: payload.overview });
    } catch (error) {
      setState({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o resumo.",
      });
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const refresh = () => {
      void loadOverview();
    };
    window.addEventListener("cms:published", refresh);
    window.addEventListener("cms:pending-changed", refresh);
    return () => {
      window.removeEventListener("cms:published", refresh);
      window.removeEventListener("cms:pending-changed", refresh);
    };
  }, [loadOverview]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--accent-on-light)]">
            Missão Servos do Espírito Santo
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
            Início do Painel
          </h1>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--text-soft)]">
            Todas as alterações são salvas como rascunho. Quando terminar,
            clique em <strong>Publicar no Site</strong> para atualizar o portal
            público.
          </p>
        </div>
        {state.status !== "unauthenticated" && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadOverview()}
            disabled={state.status === "loading"}
            className="min-h-[44px]"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Atualizar
          </Button>
        )}
      </header>

      {state.status === "loading" && (
        <div className="space-y-6" aria-label="Carregando painel">
          <Skeleton className="h-44 w-full rounded-[5px]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 w-full rounded-[5px]" />
            <Skeleton className="h-28 w-full rounded-[5px]" />
            <Skeleton className="h-28 w-full rounded-[5px]" />
          </div>
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar o resumo</AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadOverview()}
              className="min-h-[44px]"
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "unauthenticated" && (
        <Card>
          <CardHeader>
            <CardTitle>Acesso protegido</CardTitle>
            <CardDescription>
              Faça login com sua conta de responsável ou editor para visualizar
              as pendências e publicar alterações no site.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[5px] bg-[var(--black)] px-5 py-2.5 text-sm font-semibold text-[var(--white)] hover:bg-[#2a2a2a]"
            >
              Entrar no painel
            </Link>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && (
        <>
          <Card>
            <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-[-0.015em] text-[var(--black)]">
                    Status de publicação
                  </h2>
                  {state.overview.lastPublishJob && (
                    <Badge
                      variant={
                        state.overview.lastPublishJob.status === "failed"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {JOB_STATUS_LABEL[state.overview.lastPublishJob.status]}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-[var(--text-soft)] tabular-nums">
                  Última publicação:{" "}
                  <strong className="text-[var(--black)]">
                    {formatDateTimeCuiaba(
                      state.overview.lastPublishJob?.createdAt ?? null,
                    )}
                  </strong>
                </p>
                {state.overview.lastPublishJob?.status === "failed" &&
                  state.overview.lastPublishJob.errorSummary && (
                    <p className="text-xs text-red-700">
                      {state.overview.lastPublishJob.errorSummary}
                    </p>
                  )}
              </div>

              <Button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("cms:open-publish-dialog"),
                  )
                }
                className="min-h-[44px] shrink-0 bg-[var(--yellow)] px-5 font-bold text-[var(--black)] hover:bg-[#e8c200]"
              >
                <Send className="size-4" aria-hidden="true" />
                Publicar no Site
              </Button>
            </CardContent>
          </Card>

          <section
            aria-label="Indicadores rápidos"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Alterações em rascunho</CardDescription>
                <CardTitle className="text-3xl font-extrabold tabular-nums">
                  {state.overview.pendingCount}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-soft)]">
                {state.overview.pendingCount === 0
                  ? "Tudo sincronizado com o site público."
                  : "Aguardando clique em Publicar no Site."}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Anúncios ativos</CardDescription>
                <CardTitle className="text-3xl font-extrabold tabular-nums">
                  {state.overview.activeAdsCount} /{" "}
                  {state.overview.totalAdsCount}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-soft)]">
                Espaços configurados na Página Inicial.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Eventos publicados</CardDescription>
                <CardTitle className="text-3xl font-extrabold tabular-nums">
                  {state.overview.publishedEventsCount}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-soft)]">
                <Link
                  href="/eventos"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-on-light)] hover:underline"
                >
                  <Calendar className="size-3.5" aria-hidden="true" />
                  Abrir agenda
                </Link>
              </CardContent>
            </Card>
          </section>
        </>
      )}

      <section aria-label="Atalhos rápidos">
        <h2 className="mb-4 text-lg font-bold tracking-[-0.015em] text-[var(--black)]">
          Atalhos rápidos
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col gap-2 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] p-5 transition-colors hover:border-[var(--accent-on-light)] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
              >
                <Icon
                  className="size-5 text-[var(--accent-on-light)]"
                  aria-hidden="true"
                />
                <h3 className="mt-1 text-base font-bold text-[var(--black)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-soft)]">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
