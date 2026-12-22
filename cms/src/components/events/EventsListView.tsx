"use client";

import type { EventStatus } from "@missao-servos/contracts";
import {
  AlertCircle,
  Archive,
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
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GlassIcon } from "@/components/ui/glass-icon";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { AdminEventView } from "@/modules/events/service";
import type { AdminOverviewView } from "@/modules/publishing/service";
import {
  EVENT_STATUS_LABELS,
  extractApiErrorMessage,
  formatShortEventDate,
} from "./slug";

function eventLabel(event: AdminEventView) {
  return event.title.trim() || [formatShortEventDate(event.startsAt), event.venueName, event.city, event.slug].filter(Boolean).join(" · ");
}

type StatusFilter = "all" | EventStatus;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: AdminEventView[]; nextCursor: string | null };

interface StatusCardMeta {
  value: StatusFilter;
  label: string;
  barColor: string;
}

const STATUS_CARDS: StatusCardMeta[] = [
  { value: "all", label: "Todos", barColor: "bg-[#ffd500]" },
  { value: "published", label: "Publicados", barColor: "bg-emerald-400" },
  { value: "draft", label: "Rascunhos", barColor: "bg-[#9e9ea9]" },
  { value: "archived", label: "Arquivados", barColor: "bg-amber-500" },
];

export function EventsListView() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [state, setState] = useState<ListState>({ status: "loading" });
  const [counts, setCounts] = useState<{
    published: number;
    draft: number;
    archived: number;
  } | null>(null);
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

  const loadCounts = useCallback(async () => {
    try {
      const response = await fetch("/api/v1/admin/overview", {
        cache: "no-store",
      });
      if (!response.ok) return;
      const payload = (await response.json().catch(() => null)) as {
        overview?: AdminOverviewView;
      } | null;
      if (payload?.overview?.eventsByStatus) {
        setCounts(payload.overview.eventsByStatus);
      }
    } catch {
      // ignore non-critical count fetch error
    }
  }, []);

  const generation = useRef(0);
  const loadEvents = useCallback(async () => {
    const current = ++generation.current;
    setLoadingMore(false);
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
      if (current !== generation.current) return;
      setState({
        status: "ready",
        items: Array.isArray(payload.items) ? payload.items : [],
        nextCursor: payload.nextCursor ?? null,
      });
    } catch (error) {
      if (current !== generation.current) return;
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
    return () => { generation.current++; };
  }, [loadEvents]);

  useEffect(() => {
    void loadCounts();
  }, [loadCounts]);

  async function handleQuickStatus(
    eventItem: AdminEventView,
    nextStatus: EventStatus,
  ) {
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
          ? `"${eventLabel(eventItem)}" publicado.`
          : `"${eventLabel(eventItem)}" arquivado.`,
      );
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
      await Promise.all([loadEvents(), loadCounts()]);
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
      setFeedback(`"${eventLabel(deleteTarget)}" removido.`);
      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
      await Promise.all([loadEvents(), loadCounts()]);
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
    const current = generation.current;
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
          extractApiErrorMessage(
            data,
            "Não foi possível carregar mais eventos.",
          ),
        );
      }
      const payload = data as {
        items?: AdminEventView[];
        nextCursor?: string | null;
      };
      if (current !== generation.current) return;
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
      if (current !== generation.current) return;
      setActionError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar mais eventos.",
      );
    } finally {
      if (current === generation.current) setLoadingMore(false);
    }
  }

  function getCardCount(value: StatusFilter): string {
    if (counts) {
      if (value === "all") {
        return String(counts.published + counts.draft + counts.archived);
      }
      return String(counts[value]);
    }
    if (state.status === "ready" && value === statusFilter) {
      return String(state.items.length);
    }
    return "—";
  }

  const hasFilters = statusFilter !== "all" || searchQuery.length > 0;

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon icon={Calendar} tone="gold" size="md" />
          <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Eventos
          </h1>
        </div>
        <Button asChild>
          <Link href="/eventos/novo">
            <Plus className="size-4" aria-hidden="true" />
            Novo evento
          </Link>
        </Button>
      </header>

      {/* 4 compact status KPI strip matching reference bottom screen */}
      <div
        role="tablist"
        aria-label="Filtrar eventos por status"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
      >
        {STATUS_CARDS.map((card) => {
          const active = statusFilter === card.value;
          return (
            <button
              key={card.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(card.value)}
              className={cn(
                "overflow-hidden rounded-[18px] text-left transition-all focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "glass-clear"
                  : "glass-frosted hover:border-white/25",
              )}
            >
              <div className={cn("h-1 w-full", card.barColor)} />
              <div className="p-4">
                <p className="text-xs font-medium text-[#cfd4e2]">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[#f5f6fa] tabular-nums">
                  {getCardCount(card.value)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Unified toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8d8d98]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar eventos..."
              aria-label="Buscar eventos"
              className="pl-9"
            />
          </div>
          {state.status === "ready" && (
            <span className="hidden text-xs font-medium text-[#8d8d98] tabular-nums sm:inline">
              {state.items.length}{" "}
              {state.items.length === 1 ? "item" : "itens"}
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void Promise.all([loadEvents(), loadCounts()])}
          disabled={state.status === "loading"}
        >
          <RefreshCw
            className={cn(
              "size-3.5",
              state.status === "loading" && "animate-spin",
            )}
            aria-hidden="true"
          />
          Atualizar
        </Button>
      </div>

      {feedback && (
        <Alert floating key={feedback} variant="success">
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>Concluído</AlertTitle>
          <AlertDescription>{feedback}</AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert floating key={actionError} variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Erro na ação</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {state.status === "loading" && (
        <Card className="p-4" aria-label="Carregando eventos">
          <div className="space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-14 w-full" />
            ))}
          </div>
        </Card>
      )}

      {state.status === "error" && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Falha ao carregar eventos</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadEvents()}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && state.items.length === 0 && (
        <Card role="status">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <Calendar className="size-8 text-[#6e6e7a]" aria-hidden="true" />
            <p className="text-sm font-medium text-[#e4e4e7]">
              {hasFilters
                ? "Nenhum evento encontrado para este filtro."
                : "Nenhum evento cadastrado."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchInput("");
                  setSearchQuery("");
                }}
              >
                Limpar filtros
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link href="/eventos/novo">
                  <Plus className="size-4" aria-hidden="true" />
                  Criar evento
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.items.length > 0 && (
        <>
          {/* Desktop crisp dark table */}
          <Card className="hidden overflow-hidden py-0 md:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Evento</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.items.map((item) => {
                  const isBusy = busyId === item.id;
                  const dateLabel = item.endsAt
                    ? `${formatShortEventDate(item.startsAt)} — ${formatShortEventDate(item.endsAt)}`
                    : formatShortEventDate(item.startsAt);
                  const locationLabel = [item.venueName, item.city]
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-16 shrink-0 overflow-hidden rounded-[8px] bg-[#1e1e24]">
                            {item.coverMedia ? (
                              <img
                                src={item.coverMedia.publicUrl}
                                alt={eventLabel(item)}
                                className="size-full object-cover"
                                style={{
                                  objectPosition: item.coverObjectPosition,
                                }}
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center text-[#6e6e7a]">
                                <Calendar
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/eventos/${item.id}`}
                                className="max-w-[260px] truncate font-medium text-[#f4f4f6] hover:text-[#ffd500]"
                              >
                                {eventLabel(item)}
                              </Link>
                              {item.isFeatured && (
                                <Star
                                  className="size-3.5 shrink-0 fill-[#ffd500] text-[#ffd500]"
                                  aria-label="Destaque"
                                />
                              )}
                            </div>
                            <p className="max-w-[260px] truncate font-mono text-[0.7rem] text-[#8d8d98]">
                              /eventos/{item.slug}.html
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-[#c9c9d2] tabular-nums">
                        {dateLabel}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs text-[#9e9ea9]">
                        {locationLabel || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            item.status === "published"
                              ? "success"
                              : item.status === "archived"
                                ? "outline"
                                : "secondary"
                          }
                        >
                          {EVENT_STATUS_LABELS[item.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/eventos/${item.id}`}>
                              <Pencil className="size-3.5" aria-hidden="true" />
                              Editar
                            </Link>
                          </Button>
                          {item.status !== "published" ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() =>
                                void handleQuickStatus(item, "published")
                              }
                            >
                              Publicar
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={isBusy}
                              aria-label={`Arquivar ${eventLabel(item)}`}
                              onClick={() =>
                                void handleQuickStatus(item, "archived")
                              }
                            >
                              <Archive
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={isBusy}
                            aria-label={`Excluir evento ${eventLabel(item)}`}
                            onClick={() => setDeleteTarget(item)}
                            className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Mobile stacked cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {state.items.map((item) => {
              const isBusy = busyId === item.id;
              const dateLabel = item.endsAt
                ? `${formatShortEventDate(item.startsAt)} — ${formatShortEventDate(item.endsAt)}`
                : formatShortEventDate(item.startsAt);
              const locationLabel = [item.venueName, item.city]
                .filter(Boolean)
                .join(" · ");

              return (
                <Card key={item.id} className="gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-[10px] bg-[#1e1e24]">
                      {item.coverMedia ? (
                        <img
                          src={item.coverMedia.publicUrl}
                          alt={eventLabel(item)}
                          className="size-full object-cover"
                          style={{ objectPosition: item.coverObjectPosition }}
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-[#6e6e7a]">
                          <Calendar className="size-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            item.status === "published"
                              ? "success"
                              : item.status === "archived"
                                ? "outline"
                                : "secondary"
                          }
                        >
                          {EVENT_STATUS_LABELS[item.status]}
                        </Badge>
                        {item.isFeatured && (
                          <Star
                            className="size-3.5 fill-[#ffd500] text-[#ffd500]"
                            aria-label="Destaque"
                          />
                        )}
                      </div>
                      <h2 className="truncate text-sm font-semibold text-[#f4f4f6]">
                        {eventLabel(item)}
                      </h2>
                      <p className="text-xs text-[#9e9ea9] tabular-nums">
                        {dateLabel}
                      </p>
                      {locationLabel && (
                        <p className="flex items-center gap-1 truncate text-xs text-[#8d8d98]">
                          <MapPin className="size-3 shrink-0" aria-hidden="true" />
                          {locationLabel}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button asChild variant="outline" size="sm" className="flex-1">
                      <Link href={`/eventos/${item.id}`}>
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Editar
                      </Link>
                    </Button>
                    {item.status !== "published" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleQuickStatus(item, "published")}
                      >
                        Publicar
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleQuickStatus(item, "archived")}
                      >
                        Arquivar
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isBusy}
                      aria-label={`Excluir evento ${eventLabel(item)}`}
                      onClick={() => setDeleteTarget(item)}
                      className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {state.nextCursor && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
              >
                {loadingMore ? "Carregando..." : "Carregar mais"}
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir {deleteTarget && eventLabel(deleteTarget)}</DialogTitle>
            <DialogDescription>
              O evento será removido da agenda e deixará de aparecer no site.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={Boolean(busyId)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={Boolean(busyId)}
            >
              Confirmar exclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
