"use client";

import type { PageKey } from "@missao-servos/contracts";
import { AlertCircle, ArrowUpRight, FileText, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GlassIcon } from "@/components/ui/glass-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { safeJson } from "@/lib/formatters";
import { PAGE_CATALOG } from "./block-catalog";

interface PageSummary {
  pageKey: PageKey;
  totalBlocks: number;
  pendingBlocks: number;
  lastUpdatedAt: string | null;
}

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; pages: PageSummary[] };

export function PagesOverview() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const loadPages = useCallback(async (signal?: AbortSignal) => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/v1/admin/pages", {
        signal,
        cache: "no-store",
      });
      if (res.status === 401) {
        setState({ status: "unauthenticated" });
        return;
      }
      const payload = await safeJson<{
        pages?: PageSummary[];
        error?: { message?: string };
      }>(res);
      if (!res.ok || !payload?.pages) {
        setState({
          status: "error",
          message:
            payload?.error?.message ??
            "Não foi possível carregar as páginas.",
        });
        return;
      }
      setState({ status: "ready", pages: payload.pages });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setState({
        status: "error",
        message: "Erro de conexão ao consultar as páginas.",
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadPages(controller.signal);
    return () => controller.abort();
  }, [loadPages]);

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon icon={FileText} tone="blue" size="md" />
          <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Páginas
          </h1>
        </div>
        {state.status !== "unauthenticated" && (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Atualizar páginas"
            onClick={() => void loadPages()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
          </Button>
        )}
      </header>

      {state.status === "loading" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-[140px] w-full rounded-[18px]" />
          ))}
        </div>
      )}

      {state.status === "unauthenticated" && (
        <Card className="items-start p-6">
          <p className="text-sm text-[#9e9ea9]">Faça login para continuar.</p>
          <Button asChild>
            <Link href="/login">Ir para o login</Link>
          </Button>
        </Card>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Erro ao listar páginas</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadPages()}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && state.pages.length === 0 && (
        <Card>
          <CardContent className="py-10 text-sm text-[#9e9ea9]">
            Nenhuma página cadastrada.
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.pages.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {state.pages.map((page) => {
            const meta = PAGE_CATALOG[page.pageKey];
            return (
              <Link
                key={page.pageKey}
                href={`/paginas/${page.pageKey}`}
                data-testid={`page-card-${page.pageKey}`}
                className="glass-frosted group flex min-h-[144px] flex-col justify-between rounded-[20px] p-5 transition-all hover:border-white/25 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-[#f5f6fa]">
                      {meta.label}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#9da3b4]">
                      {meta.description}
                    </p>
                  </div>
                  <span className="glass-clear inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#eef0f6] transition-colors group-hover:bg-[#ffd500] group-hover:text-[#090a0f]">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="text-[#8d8d98]">
                    {page.totalBlocks}{" "}
                    {page.totalBlocks === 1 ? "seção" : "seções"}
                  </span>
                  {page.pendingBlocks > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#ffd500]">
                      <span
                        className="size-1.5 rounded-full bg-[#ffd500]"
                        aria-hidden="true"
                      />
                      {page.pendingBlocks} em rascunho
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
