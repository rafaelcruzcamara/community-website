"use client";

import type { EventStatus } from "@missao-servos/contracts";
import {
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminEventView } from "@/modules/events/service";
import {
  EVENT_STATUS_LABELS,
  extractApiErrorMessage,
  formatShortEventDate,
} from "./slug";

type StatusFilter = "all" | EventStatus;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: AdminEventView[]; nextCursor: string | null };

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "published", label: "Publicados" },
  { value: "draft", label: "Rascunhos" },
  { value: "archived", label: "Arquivados" },
];

export function EventsListView() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminEventView | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadEvents = useCallback(async () => {
    setState({ status: "loading" });
    setActionError(null);
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      params.set("limit", "50");
      if (searchQuery) {
        params.set("q", searchQuery);
      }

      const response = await fetch(`/api/v1/admin/events?${params.toString()}`, {
        cache: "no-store",
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível carregar os eventos."),
        );
      }

      const payload = data as {
        items?: AdminEventView[];
        nextCursor?: string | null;
      };
      setState({
        status: "ready",
        items: Array.isArray(payload.items) ? payload.items : [],
        nextCursor: payload.nextCursor ?? null,
      });
    } catch (error) {
      setState({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os eventos.",
      });
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  async function handleQuickStatus(eventItem: AdminEventView, nextStatus: EventStatus) {
    setBusyId(eventItem.id);
    setActionError(null);
    setFeedback(null);
    try {
      const response = await fetch(`/api/v1/admin/events/${eventItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível atualizar o status."),
        );
      }
      setFeedback(
        nextStatus === "published"
          ? `Evento "${eventItem.title}" marcado como publicado.`
          : `Evento "${eventItem.title}" arquivado com segurança.`,
      );
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
      await loadEvents();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o status.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setActionError(null);
    setFeedback(null);
    try {
      const response = await fetch(`/api/v1/admin/events/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível excluir o evento."),
        );
      }
      setFeedback(`Evento "${deleteTarget.title}" removido da agenda.`);
      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
      await loadEvents();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o evento.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleLoadMore() {
    if (state.status !== "ready" || !state.nextCursor) return;
    setLoadingMore(true);
    setActionError(null);
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      params.set("limit", "50");
      params.set("cursor", state.nextCursor);
      if (searchQuery) params.set("q", searchQuery);

      const response = await fetch(`/api/v1/admin/events?${params.toString()}`, {
        cache: "no-store",
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível carregar mais eventos."),
        );
      }
      const payload = data as {
        items?: AdminEventView[];
        nextCursor?: string | null;
      };
      const nextItems = Array.isArray(payload.items) ? payload.items : [];
      setState((prev) =>
        prev.status === "ready"
          ? {
              status: "ready",
              items: [...prev.items, ...nextItems],
              nextCursor: payload.nextCursor ?? null,
            }
          : prev,
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar mais eventos.",
      );
    } finally {
      setLoadingMore(false);
    }
  }

  const hasFilters = statusFilter !== "all" || searchQuery.length > 0;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link
            href="/"
            className="mb-3 inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-on-light)] hover:text-[var(--black)] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar ao início
          </Link>
          <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
            Eventos
          </h1>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--text-soft)]">
            Cadastre retiros, acampamentos e encontros. Apenas eventos
            publicados dentro da janela de exibição aparecem no site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadEvents()}
            disabled={state.status === "loading"}
            className="min-h-[44px]"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Atualizar
          </Button>
          <Link
            href="/eventos/novo"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[5px] bg-[var(--black)] px-4 py-2 text-sm font-semibold text-[var(--white)] transition-colors hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo evento
          </Link>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filtrar eventos por status"
            className="flex flex-wrap gap-2"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={
                    active
                      ? "min-h-[44px] rounded-[5px] bg-[var(--black)] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--white)]"
                      : "min-h-[44px] rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-soft)] transition-colors hover:border-[var(--accent-on-light)] hover:text-[var(--black)]"
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-soft)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar por título ou endereço..."
              aria-label="Buscar eventos"
              className="min-h-[44px] pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {feedback && (
        <Alert className="mb-5 border-[var(--border-light)] bg-[var(--white)]">
          <CheckCircle2
            className="size-4 text-[var(--accent-on-light)]"
            aria-hidden="true"
          />
          <AlertTitle>Alteração concluída</AlertTitle>
          <AlertDescription>{feedback}</AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert variant="destructive" className="mb-5">
          <AlertTitle>Não foi possível concluir a ação</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {state.status === "loading" && (
        <div className="space-y-4" aria-label="Carregando eventos">
          {[1, 2, 3].map((row) => (
            <Card key={row}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Skeleton className="aspect-video w-full rounded-[5px] sm:w-44 sm:shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertTitle>Falha ao carregar eventos</AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadEvents()}
              className="min-h-[44px] shrink-0"
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && state.items.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <Calendar
              className="size-8 text-[var(--accent-on-light)]"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-lg font-bold text-[var(--black)]">
                {hasFilters
                  ? "Nenhum evento encontrado para este filtro"
                  : "Nenhum evento cadastrado ainda"}
              </h2>
              <p className="mt-1 max-w-[48ch] text-sm text-[var(--text-soft)]">
                {hasFilters
                  ? "Ajuste o status selecionado ou limpe a busca para visualizar outros eventos."
                  : "Crie o primeiro evento da agenda para exibir datas, local e link de inscrição no site."}
              </p>
            </div>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchInput("");
                  setSearchQuery("");
                }}
              >
                Limpar filtros
              </Button>
            ) : (
              <Link
                href="/eventos/novo"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[5px] bg-[var(--black)] px-5 py-2.5 text-sm font-semibold text-[var(--white)] hover:bg-[#2a2a2a]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Criar primeiro evento
              </Link>
            )}
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.items.length > 0 && (
        <div className="space-y-4">
          {state.items.map((item) => {
            const isBusy = busyId === item.id;
            const dateLabel = item.endsAt
              ? `${formatShortEventDate(item.startsAt)} — ${formatShortEventDate(item.endsAt)}`
              : formatShortEventDate(item.startsAt);
            const locationLabel = [item.venueName, item.city]
              .filter(Boolean)
              .join(" · ");

            return (
              <Card
                key={item.id}
                className="transition-colors hover:border-[var(--accent-on-light)]"
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="aspect-video w-full shrink-0 overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[#efede6] sm:w-44">
                    {item.coverMedia ? (
                      <img
                        src={item.coverMedia.publicUrl}
                        alt={item.title}
                        className="size-full object-cover"
                        style={{ objectPosition: item.coverObjectPosition }}
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-xs font-medium text-[var(--text-soft)]">
                        Sem capa
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.status === "published"
                            ? "default"
                            : item.status === "archived"
                              ? "outline"
                              : "secondary"
                        }
                      >
                        {EVENT_STATUS_LABELS[item.status]}
                      </Badge>
                      {item.isFeatured && (
                        <Badge
                          variant="outline"
                          className="border-[var(--accent-on-light)] text-[var(--accent-on-light)]"
                        >
                          <Star className="mr-1 size-3" aria-hidden="true" />
                          Destaque
                        </Badge>
                      )}
                      {item.categoryLabel && (
                        <span className="text-xs font-medium text-[var(--text-soft)]">
                          {item.categoryLabel}
                        </span>
                      )}
                    </div>

                    <h2 className="truncate text-lg font-bold tracking-[-0.01em] text-[var(--black)]">
                      {item.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-soft)] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-3.5" aria-hidden="true" />
                        {dateLabel}
                      </span>
                      {locationLabel && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          {locationLabel}
                        </span>
                      )}
                      <span className="truncate font-mono text-[0.72rem]">
                        /eventos/{item.slug}.html
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Link
                      href={`/eventos/${item.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] px-3.5 text-sm font-medium text-[var(--black)] transition-colors hover:border-[var(--black)]"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      Editar
                    </Link>

                    {item.status !== "published" ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void handleQuickStatus(item, "published")}
                        className="min-h-[44px]"
                      >
                        Publicar
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void handleQuickStatus(item, "archived")}
                        className="min-h-[44px]"
                      >
                        <Archive className="size-4" aria-hidden="true" />
                        Arquivar
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      disabled={isBusy}
                      aria-label={`Excluir evento ${item.title}`}
                      onClick={() => setDeleteTarget(item)}
                      className="min-h-[44px] text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {state.nextCursor && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
                className="min-h-[44px]"
              >
                {loadingMore ? "Carregando..." : "Carregar mais eventos"}
              </Button>
            </div>
          )}
        </div>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir evento</DialogTitle>
            <DialogDescription>
              Tem certeza de que deseja remover{" "}
              <strong>{deleteTarget?.title}</strong> da agenda? O registro será
              retirado do site com segurança.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={Boolean(busyId)}
              className="min-h-[44px]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={Boolean(busyId)}
              className="min-h-[44px]"
            >
              Confirmar exclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
