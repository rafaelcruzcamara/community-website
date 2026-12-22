"use client";

import { History, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCuiabaDateTime } from "@/lib/formatters";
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
  cron: "Agendamento diário",
  rollback: "Reversão",
} as const;

const STATUS_LABELS = {
  triggered: "Iniciada",
  queued: "Na fila",
  failed: "Falhou",
} as const;

const ACTION_LABELS: Record<string, string> = {
  "site.publish.started": "Publicação iniciada",
  "site.publish.triggered": "Atualização do site acionada",
  "site.publish.failed": "Falha ao atualizar o site",
  "ad.toggle_visibility": "Visibilidade de anúncio alterada",
  "ad.update": "Anúncio atualizado",
  "ad.publish": "Anúncios publicados",
  "content_block.update": "Bloco de página salvo em rascunho",
  "content_block.rollback": "Versão anterior restaurada",
  "content_block.publish": "Blocos publicados",
  "event.create": "Evento criado",
  "event.update": "Evento atualizado",
  "event.publish": "Evento publicado",
  "event.archive": "Evento arquivado",
  "event.delete": "Evento removido",
  "media.confirm": "Mídia enviada para a biblioteca",
  "media.delete": "Mídia removida",
  "media.migration.sync": "Mídias sincronizadas",
  "invitation.create": "Convite de equipe criado",
  "invitation.revoke": "Convite revogado",
  "invitation.accept": "Convite aceito",
  "invitation.bootstrap_owner": "Convite do responsável gerado",
  "user.update": "Membro da equipe atualizado",
};

const ENTITY_LABELS: Record<string, string> = {
  publish: "Publicação",
  content_block: "Seção de página",
  ad_slot: "Anúncio",
  event: "Evento",
  media: "Mídia",
  user: "Equipe",
  invitation: "Convite",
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
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--accent-on-light)]">
            Transparência editorial
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
            Histórico e Auditoria
          </h1>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--text-soft)]">
            Consulte as publicações enviadas ao site e as últimas alterações
            realizadas pela equipe (horários de Cuiabá).
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => void loadHistory()}
          disabled={state.status === "loading"}
          className="min-h-[44px]"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Atualizar
        </Button>
      </header>

      {state.status === "loading" && (
        <div className="space-y-4" aria-label="Carregando histórico">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertTitle>Falha ao carregar o histórico</AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadHistory()}
              className="min-h-[44px]"
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && (
        <Tabs defaultValue="jobs" className="space-y-6">
          <TabsList className="flex h-auto w-full flex-col sm:inline-flex sm:w-fit sm:flex-row">
            <TabsTrigger value="jobs" className="min-h-[40px] w-full px-4 sm:w-auto">
              Publicações do Site ({state.jobs.length})
            </TabsTrigger>
            <TabsTrigger value="audit" className="min-h-[40px] w-full px-4 sm:w-auto">
              Registro de Atividades ({state.auditLogs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="jobs" className="space-y-3">
            {state.jobs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                  <History
                    className="size-7 text-[var(--accent-on-light)]"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-[var(--black)]">
                    Nenhuma publicação registrada ainda.
                  </p>
                </CardContent>
              </Card>
            ) : (
              state.jobs.map((job) => (
                <Card key={job.id}>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            job.status === "failed"
                              ? "destructive"
                              : job.status === "triggered"
                                ? "default"
                                : "secondary"
                          }
                        >
                          {STATUS_LABELS[job.status]}
                        </Badge>
                        <span className="text-sm font-semibold text-[var(--black)]">
                          {TRIGGER_LABELS[job.triggerSource]}
                        </span>
                        <span className="text-xs text-[var(--text-soft)] tabular-nums">
                          {job.changesCount}{" "}
                          {job.changesCount === 1
                            ? "alteração"
                            : "alterações"}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-soft)] tabular-nums">
                        {formatCuiabaDateTime(job.createdAt)} ·{" "}
                        {job.triggeredByName ??
                          (job.triggerSource === "cron"
                            ? "Rotina automática"
                            : "Equipe")}
                      </p>
                      {job.errorSummary && (
                        <p className="text-xs text-red-700">
                          {job.errorSummary}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="audit" className="space-y-3">
            {state.auditLogs.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                  <History
                    className="size-7 text-[var(--accent-on-light)]"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-[var(--black)]">
                    Nenhuma atividade registrada ainda.
                  </p>
                </CardContent>
              </Card>
            ) : (
              state.auditLogs.map((log) => (
                <Card key={log.id}>
                  <CardContent className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[var(--black)]">
                        {ACTION_LABELS[log.action] ?? log.action}
                      </p>
                      <p className="text-xs text-[var(--text-soft)]">
                        {ENTITY_LABELS[log.entityType] ?? log.entityType} ·{" "}
                        {log.actorName ?? "Sistema"}
                      </p>
                    </div>
                    <span className="text-xs text-[var(--text-soft)] tabular-nums">
                      {formatCuiabaDateTime(log.createdAt)}
                    </span>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      )}
    </main>
  );
}
