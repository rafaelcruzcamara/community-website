"use client";

import type { PageKey } from "@missao-servos/contracts";
import { AlertCircle, History, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface BlockRevision {
  id: string;
  schemaVersion: number;
  createdAt: string;
}

interface RevisionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pageKey: PageKey;
  blockKey: string;
  blockLabel: string;
  onRestored: (draftData: Record<string, unknown>) => void;
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; revisions: BlockRevision[] };

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("pt-BR", {
    timeZone: "America/Cuiaba",
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function RevisionsDialog({
  open,
  onOpenChange,
  pageKey,
  blockKey,
  blockLabel,
  onRestored,
}: RevisionsDialogProps) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadRevisions = useCallback(
    async (signal?: AbortSignal) => {
      setState({ status: "loading" });
      setActionError(null);
      try {
        const res = await fetch(
          `/api/v1/admin/pages/${encodeURIComponent(pageKey)}/blocks/${encodeURIComponent(blockKey)}/revisions`,
          { signal, cache: "no-store" },
        );
        const payload = (await res.json()) as {
          revisions?: BlockRevision[];
          error?: { message?: string };
        };
        if (!res.ok || !payload.revisions) {
          setState({
            status: "error",
            message:
              payload.error?.message ??
              "Não foi possível carregar o histórico.",
          });
          return;
        }
        setState({ status: "ready", revisions: payload.revisions });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({
          status: "error",
          message: "Erro de conexão ao buscar versões anteriores.",
        });
      }
    },
    [blockKey, pageKey],
  );

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void loadRevisions(controller.signal);
    return () => controller.abort();
  }, [loadRevisions, open]);

  async function handleRestore(revisionId: string) {
    setRestoringId(revisionId);
    setActionError(null);
    try {
      const res = await fetch(
        `/api/v1/admin/pages/${encodeURIComponent(pageKey)}/blocks/${encodeURIComponent(blockKey)}/rollback`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revisionId }),
        },
      );
      const payload = (await res.json()) as {
        block?: { draftData: Record<string, unknown> };
        error?: { message?: string };
      };
      if (!res.ok || !payload.block) {
        setActionError(
          payload.error?.message ??
            "Não foi possível restaurar esta versão. Apenas o responsável pode reverter blocos.",
        );
        return;
      }
      onRestored(payload.block.draftData);
      onOpenChange(false);
    } catch {
      setActionError("Erro de conexão ao restaurar versão.");
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-4 text-[var(--accent-on-light)]" />
            Histórico — {blockLabel}
          </DialogTitle>
          <DialogDescription>
            Restaurar uma versão coloca o conteúdo antigo no rascunho para você
            revisar antes de publicar novamente.
          </DialogDescription>
        </DialogHeader>

        {actionError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Não foi possível restaurar</AlertTitle>
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}

        {state.status === "loading" && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}

        {state.status === "error" && (
          <div className="flex flex-col items-start gap-3">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Erro ao carregar histórico</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadRevisions()}
            >
              <RefreshCw className="size-3.5" />
              Tentar novamente
            </Button>
          </div>
        )}

        {state.status === "ready" && state.revisions.length === 0 && (
          <p className="py-4 text-sm text-[var(--text-soft)]">
            Ainda não há versões publicadas registradas para este bloco.
          </p>
        )}

        {state.status === "ready" && state.revisions.length > 0 && (
          <div className="flex flex-col gap-2.5">
            {state.revisions.map((rev, idx) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold tabular-nums text-[var(--black)]">
                    {formatDateTime(rev.createdAt)} (MT)
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {idx === 0 ? "Versão publicada mais recente" : `Versão v${rev.schemaVersion}`}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={restoringId !== null}
                  onClick={() => void handleRestore(rev.id)}
                  className="min-h-[38px]"
                >
                  {restoringId === rev.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="size-3.5" />
                  )}
                  Restaurar no rascunho
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
