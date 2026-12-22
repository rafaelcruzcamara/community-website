"use client";

import {
  AlertCircle,
  Calendar,
  FileText,
  History,
  Images,
  Megaphone,
  RefreshCw,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GlassIcon } from "@/components/ui/glass-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatAuditActivity,
  type ActivityKind,
} from "@/lib/activity-format";
import { formatCuiabaDateTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AuditLogView,
  PublishJobView,
} from "@/modules/publishing/service";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; jobs: PublishJobView[]; auditLogs: AuditLogView[] };

const TRIGGER_LABELS = {
  manual: "Manual",
  cron: "Agendada",
  rollback: "Reversão",
} as const;

const STATUS_LABELS = {
  triggered: "Iniciada",
  queued: "Na fila",
  failed: "Falhou",
} as const;

const ACTIVITY_ICONS: Record<ActivityKind, LucideIcon> = {
  page: FileText,
  event: Calendar,
  ad: Megaphone,
  media: Images,
  publish: History,
  team: Users,
};

export function HistoryView() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const loadHistory = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/v1/admin/publish/jobs", {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as {
        jobs?: PublishJobView[];
        auditLogs?: AuditLogView[];
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload) {
        throw new Error(
          payload?.error?.message ?? "Não foi possível carregar o histórico.",
        );
      }

      setState({
        status: "ready",
        jobs: Array.isArray(payload.jobs) ? payload.jobs : [],
        auditLogs: Array.isArray(payload.auditLogs) ? payload.auditLogs : [],
      });
    } catch (error) {
      setState({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o histórico.",
      });
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const refresh = () => {
      void loadHistory();
    };
    window.addEventListener("cms:published", refresh);
    return () => window.removeEventListener("cms:published", refresh);
  }, [loadHistory]);

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon icon={History} tone="violet" size="md" />
          <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Histórico
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Atualizar histórico"
          onClick={() => void loadHistory()}
          disabled={state.status === "loading"}
        >
          <RefreshCw
            className={cn(
              "size-4",
              state.status === "loading" && "animate-spin",
            )}
            aria-hidden="true"
          />
        </Button>
      </header>

      {state.status === "loading" && (
        <div className="space-y-4" aria-label="Carregando histórico">
          <Skeleton className="h-11 w-72 rounded-[12px]" />
          <Skeleton className="h-64 w-full rounded-[20px]" />
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Erro ao carregar histórico</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadHistory()}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && (
        <Tabs defaultValue="jobs" className="gap-5">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="jobs">
              Publicações ({state.jobs.length})
            </TabsTrigger>
            <TabsTrigger value="audit">
              Atividades ({state.auditLogs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="jobs">
            <Card className="py-0">
              {state.jobs.length === 0 ? (
                <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                  <GlassIcon icon={History} tone="violet" size="md" />
                  <p className="text-sm text-[#9da3b4]">
                    Nenhuma publicação registrada.
                  </p>
                </CardContent>
              ) : (
                <ul className="divide-y divide-white/[0.07]">
                  {state.jobs.map((job) => (
                    <li
                      key={job.id}
                      className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              job.status === "failed"
                                ? "destructive"
                                : job.status === "triggered"
                                  ? "success"
                                  : "secondary"
                            }
                          >
                            {STATUS_LABELS[job.status]}
                          </Badge>
                          <span className="text-sm font-medium text-[#f5f6fa]">
                            {TRIGGER_LABELS[job.triggerSource]}
                          </span>
                          <span className="text-xs text-[#9da3b4] tabular-nums">
                            {job.changesCount}{" "}
                            {job.changesCount === 1
                              ? "alteração"
                              : "alterações"}
                          </span>
                        </div>
                        {job.errorSummary && (
                          <p className="text-xs text-red-200">
                            {job.errorSummary}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-[#9da3b4] tabular-nums">
                        {formatCuiabaDateTime(job.createdAt)} ·{" "}
                        {job.triggeredByName ??
                          (job.triggerSource === "cron"
                            ? "Automático"
                            : "Equipe")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="audit">
            <Card className="py-0">
              {state.auditLogs.length === 0 ? (
                <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                  <GlassIcon icon={History} tone="violet" size="md" />
                  <p className="text-sm text-[#9da3b4]">
                    Nenhuma atividade registrada.
                  </p>
                </CardContent>
              ) : (
                <ul className="divide-y divide-white/[0.07]">
                  {state.auditLogs.map((log) => {
                    const item = formatAuditActivity(log);
                    const ItemIcon = ACTIVITY_ICONS[item.kind];
                    const rowInner = (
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
                          {formatCuiabaDateTime(log.createdAt)}
                        </span>
                      </>
                    );

                    return (
                      <li key={log.id}>
                        {item.href ? (
                          <Link
                            href={item.href}
                            className="flex flex-col gap-2 px-6 py-3.5 transition-colors hover:bg-white/[0.045] sm:flex-row sm:items-center sm:justify-between"
                          >
                            {rowInner}
                          </Link>
                        ) : (
                          <div className="flex flex-col gap-2 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                            {rowInner}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </main>
  );
}
