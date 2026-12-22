"use client";

import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  FileText,
  History,
  Images,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatShortEventDate } from "@/components/events/slug";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GlassIcon } from "@/components/ui/glass-icon";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAuditActivity,
  type ActivityKind,
} from "@/lib/activity-format";
import { formatCuiabaDateTime, formatCuiabaTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AdminOverviewView } from "@/modules/publishing/service";

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; overview: AdminOverviewView };

const ACTIVITY_ICONS: Record<ActivityKind, LucideIcon> = {
  page: FileText,
  event: Calendar,
  ad: Megaphone,
  media: Images,
  publish: History,
  team: Users,
};

function getFirstName(fullName?: string): string {
  const first = fullName?.trim().split(/\s+/)[0];
  return first || "Equipe";
}

function GlassArrowLink({
  href,
  label,
  accent = false,
}: {
  href: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring",
        accent
          ? "bg-[#ffd500] text-[#090a0f] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
          : "glass-clear text-[#eef0f6] hover:bg-white/[0.14]",
      )}
    >
      <ArrowUpRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

export function DashboardView({
  userName,
}: {
  userName?: string;
  userRole?: "owner" | "editor";
}) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const loadOverview = useCallback(async () => {
    setState((prev) => (prev.status === "ready" ? prev : { status: "loading" }));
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

  const firstName = getFirstName(userName);

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-[1.9rem] font-bold tracking-[-0.03em] text-[#f5f6fa] sm:text-[2.2rem]">
          Olá, {firstName}
        </h1>
        {state.status !== "unauthenticated" && (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Atualizar resumo"
            onClick={() => void loadOverview()}
          >
            <RefreshCw
              className={cn(
                "size-4",
                state.status === "loading" && "animate-spin",
              )}
              aria-hidden="true"
            />
          </Button>
        )}
      </header>

      {state.status === "loading" && (
        <div
          className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          aria-label="Carregando painel"
        >
          <Skeleton className="h-[144px] rounded-[22px] lg:col-span-12" />
          <Skeleton className="h-[144px] rounded-[20px] lg:col-span-4" />
          <Skeleton className="h-[144px] rounded-[20px] lg:col-span-4" />
          <Skeleton className="h-[144px] rounded-[20px] lg:col-span-4" />
          <Skeleton className="h-[280px] rounded-[20px] lg:col-span-7" />
          <Skeleton className="h-[280px] rounded-[20px] lg:col-span-5" />
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertTitle>Erro ao carregar resumo</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadOverview()}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "unauthenticated" && (
        <Card className="items-start p-6">
          <h2 className="text-lg font-semibold">Sessão expirada</h2>
          <Button asChild>
            <Link href="/login">Entrar no painel</Link>
          </Button>
        </Card>
      )}

      {state.status === "ready" && (() => {
        const { overview } = state;
        const totalPending =
          overview.pendingCount + overview.eventsPendingRebuild;
        const upcomingEvents = overview.upcomingEvents ?? [];
        const recentActivity = overview.recentActivity ?? [];
        const deployState = overview.deployStatus?.state ?? "idle";
        const isPublishingNow = deployState === "publishing";
        const isFailed =
          deployState === "failed" || overview.lastDeployFailed === true;
        const lastPublishTime = overview.lastPublishJob
          ? formatCuiabaTime(
              overview.deployStatus?.liveBuiltAt ??
                overview.lastPublishJob.createdAt,
            )
          : null;
        const mediaCount = overview.mediaCount ?? 0;

        return (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Hero Highlight — Última publicação (One UI Blur Glass) */}
            <Card
              surface="blur"
              className="flex-col justify-between gap-5 rounded-[22px] p-6 sm:flex-row sm:items-center sm:p-7 lg:col-span-12"
            >
              <div className="flex items-start gap-4 sm:items-center sm:gap-5">
                <GlassIcon
                  icon={
                    isPublishingNow
                      ? Loader2
                      : isFailed
                        ? AlertCircle
                        : CheckCircle2
                  }
                  tone={
                    isFailed ? "coral" : isPublishingNow ? "gold" : "emerald"
                  }
                  size="lg"
                  iconClassName={isPublishingNow ? "animate-spin" : undefined}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium tracking-[0.06em] text-[#cfd4e2] uppercase">
                    Última publicação
                  </p>
                  <p className="mt-1 text-[1.75rem] leading-tight font-bold tracking-[-0.03em] text-[#f5f6fa] tabular-nums sm:text-[2.15rem]">
                    {isPublishingNow
                      ? "Atualizando site..."
                      : isFailed
                        ? "Falha na publicação"
                        : lastPublishTime
                          ? `Publicado às ${lastPublishTime}`
                          : "Sem publicações ainda"}
                  </p>
                  <p className="mt-1.5 text-sm text-[#b9c0d2] tabular-nums">
                    {isPublishingNow
                      ? "Aguardando o novo build ficar no ar."
                      : overview.lastPublishJob
                        ? `${formatCuiabaDateTime(overview.lastPublishJob.createdAt)} · ${overview.lastPublishJob.changesCount} ${overview.lastPublishJob.changesCount === 1 ? "alteração" : "alterações"}${overview.lastPublishJob.triggeredByName ? ` · ${overview.lastPublishJob.triggeredByName}` : ""}`
                        : "Quando você publicar alterações, o status aparecerá aqui."}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span
                  className={cn(
                    "glass-clear inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium tabular-nums",
                    totalPending > 0 ? "text-[#ffd500]" : "text-emerald-200",
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      totalPending > 0 ? "bg-[#ffd500]" : "bg-emerald-400",
                    )}
                    aria-hidden="true"
                  />
                  {totalPending === 0
                    ? "Tudo sincronizado"
                    : `${totalPending} ${totalPending === 1 ? "alteração pendente" : "alterações pendentes"}`}
                </span>
                <GlassArrowLink
                  href="/historico"
                  label="Ver histórico de publicações"
                />
              </div>
            </Card>

            {/* Row 2 — 3 Compact Frosted KPI Cards */}
            <Card
              surface="frosted"
              className="min-h-[144px] justify-between gap-4 p-5 lg:col-span-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <GlassIcon icon={Sparkles} tone="gold" size="sm" />
                  <span className="text-sm font-medium text-[#cfd4e2]">
                    Pendências
                  </span>
                </div>
                <GlassArrowLink
                  href="/paginas"
                  label="Ver páginas com pendências"
                  accent={totalPending > 0}
                />
              </div>
              <div>
                <p className="text-[2rem] leading-none font-bold tracking-[-0.03em] text-[#f5f6fa] tabular-nums">
                  {totalPending}
                </p>
                <p className="mt-2 text-xs text-[#9da3b4]">
                  {totalPending === 0
                    ? "Nada pendente"
                    : "Aguardando publicação"}
                </p>
              </div>
            </Card>

            <Card
              surface="frosted"
              className="min-h-[144px] justify-between gap-4 p-5 lg:col-span-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <GlassIcon icon={Megaphone} tone="coral" size="sm" />
                  <span className="text-sm font-medium text-[#cfd4e2]">
                    Anúncios
                  </span>
                </div>
                <GlassArrowLink href="/anuncios" label="Abrir anúncios" />
              </div>
              <div>
                <p className="text-[2rem] leading-none font-bold tracking-[-0.03em] text-[#f5f6fa] tabular-nums">
                  {overview.activeAdsCount}/{overview.totalAdsCount}
                </p>
                <p className="mt-2 text-xs text-[#9da3b4]">Banners ativos</p>
              </div>
            </Card>

            <Card
              surface="frosted"
              className="min-h-[144px] justify-between gap-4 p-5 lg:col-span-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <GlassIcon icon={Images} tone="blue" size="sm" />
                  <span className="text-sm font-medium text-[#cfd4e2]">
                    Mídias
                  </span>
                </div>
                <GlassArrowLink href="/midia" label="Abrir biblioteca de mídia" />
              </div>
              <div>
                <p className="text-[2rem] leading-none font-bold tracking-[-0.03em] text-[#f5f6fa] tabular-nums">
                  {mediaCount}
                </p>
                <p className="mt-2 text-xs text-[#9da3b4]">Fotos e vídeos</p>
              </div>
            </Card>

            {/* Row 3 Left — Atividade recente (exact edited targets) */}
            <Card surface="frosted" className="gap-4 p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#f5f6fa]">
                  Atividade recente
                </h2>
                <GlassArrowLink
                  href="/historico"
                  label="Ver histórico completo"
                />
              </div>

              {recentActivity.length === 0 ? (
                <p className="py-8 text-sm text-[#9da3b4]">
                  Nenhuma atividade registrada.
                </p>
              ) : (
                <ul className="divide-y divide-white/[0.07]">
                  {recentActivity.slice(0, 6).map((log) => {
                    const item = formatAuditActivity(log);
                    const ItemIcon = ACTIVITY_ICONS[item.kind];
                    const rowContent = (
                      <>
                        <div className="flex min-w-0 items-center gap-3.5">
                          <GlassIcon
                            icon={ItemIcon}
                            tone={item.tone}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#f5f6fa]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#9da3b4]">
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-[#9da3b4] tabular-nums">
                          {formatCuiabaTime(log.createdAt) ?? ""}
                        </span>
                      </>
                    );

                    return (
                      <li key={log.id}>
                        {item.href ? (
                          <Link
                            href={item.href}
                            className="-mx-2 flex items-center justify-between gap-3 rounded-[12px] px-2 py-3 transition-colors hover:bg-white/[0.045]"
                          >
                            {rowContent}
                          </Link>
                        ) : (
                          <div className="flex items-center justify-between gap-3 py-3">
                            {rowContent}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {/* Row 3 Right — Próximos eventos */}
            <Card surface="frosted" className="gap-4 p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#f5f6fa]">
                  Próximos eventos
                </h2>
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/eventos/novo">
                      <Plus className="size-3.5" aria-hidden="true" />
                      Novo
                    </Link>
                  </Button>
                  <GlassArrowLink
                    href="/eventos"
                    label="Ver todos os eventos"
                  />
                </div>
              </div>

              {upcomingEvents.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
                  <GlassIcon icon={Calendar} tone="gold" size="md" />
                  <p className="text-sm text-[#9da3b4]">
                    Nenhum evento cadastrado.
                  </p>
                  <Button asChild size="sm">
                    <Link href="/eventos/novo">Criar evento</Link>
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.07]">
                  {upcomingEvents.slice(0, 5).map((evt) => (
                    <li key={evt.id}>
                      <Link
                        href={`/eventos/${evt.id}`}
                        className="-mx-2 flex items-center gap-3.5 rounded-[12px] px-2 py-3 transition-colors hover:bg-white/[0.045]"
                      >
                        <div className="h-10 w-16 shrink-0 overflow-hidden rounded-[9px] border border-white/[0.1] bg-white/[0.04]">
                          {evt.coverUrl ? (
                            <img
                              src={evt.coverUrl}
                              alt={evt.title || evt.slug}
                              className="size-full object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-[#9da3b4]">
                              <Calendar className="size-4" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#f5f6fa]">
                            {evt.title || evt.slug}
                          </p>
                          <p className="mt-0.5 text-xs text-[#9da3b4] tabular-nums">
                            {formatShortEventDate(evt.startsAt)}
                            {evt.categoryLabel ? ` · ${evt.categoryLabel}` : ""}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            evt.status === "published"
                              ? "bg-emerald-400"
                              : "bg-[#ffd500]",
                          )}
                          title={
                            evt.status === "published" ? "Publicado" : "Rascunho"
                          }
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        );
      })()}
    </main>
  );
}
