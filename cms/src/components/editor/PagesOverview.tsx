"use client";

import type { PageKey } from "@missao-servos/contracts";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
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
            "Não foi possível carregar a lista de páginas.",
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
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-10">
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
            Páginas do site
          </h1>
          <p className="mt-1.5 max-w-[62ch] text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
            Escolha uma página para editar textos, fotos e listas dentro das
            seções fixas, sem alterar o layout.
          </p>
        </div>
      </header>

      {state.status === "loading" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 w-full" />
          ))}
        </div>
      )}

      {state.status === "unauthenticated" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert>
              <AlertCircle />
              <AlertTitle>Sessão necessária</AlertTitle>
              <AlertDescription>
                Faça login para editar o conteúdo das páginas.
              </AlertDescription>
            </Alert>
            <Button asChild className="min-h-[44px] font-semibold">
              <Link href="/login">Ir para o login</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "error" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Erro ao listar páginas</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadPages()}
              className="min-h-[44px]"
            >
              <RefreshCw className="size-4" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.pages.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 py-10">
            <p className="text-sm text-[var(--text-soft)]">
              Nenhuma página cadastrada ainda.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadPages()}
              className="min-h-[44px]"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Atualizar
            </Button>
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
                className="group focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)] rounded-[5px]"
              >
                <Card className="h-full transition-colors group-hover:border-[var(--accent-on-light)]">
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <CardTitle className="text-lg">{meta.label}</CardTitle>
                      {page.pendingBlocks > 0 && (
                        <Badge
                          variant="outline"
                          className="border-[var(--accent-on-light)] text-[var(--accent-on-light)] tabular-nums"
                        >
                          {page.pendingBlocks} em rascunho
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="leading-[1.55]">
                      {meta.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto pt-0">
                    <p className="text-xs font-medium tabular-nums text-[var(--muted)]">
                      {page.totalBlocks}{" "}
                      {page.totalBlocks === 1 ? "seção editável" : "seções editáveis"}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
