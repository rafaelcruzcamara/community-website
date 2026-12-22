"use client";

import {
  Calendar,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  History,
  Images,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  RefreshCw,
  Send,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect, useRef,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { PAGE_CATALOG } from "@/components/editor/block-catalog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GlassIcon, type GlassIconTone } from "@/components/ui/glass-icon";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatCuiabaTime, safeJson } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { DeployStatusView } from "@/modules/publishing/deploy-status";
import type {
  AdminOverviewView,
  PublishJobView,
  PublishSiteResult,
} from "@/modules/publishing/service";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  tone: GlassIconTone;
  ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Início", icon: LayoutDashboard, tone: "gold" },
  { href: "/paginas", label: "Páginas", icon: FileText, tone: "blue" },
  { href: "/eventos", label: "Eventos", icon: Calendar, tone: "gold" },
  { href: "/anuncios", label: "Anúncios", icon: Megaphone, tone: "coral" },
  { href: "/midia", label: "Mídia", icon: Images, tone: "violet" },
  { href: "/historico", label: "Histórico", icon: History, tone: "violet" },
  { href: "/equipe", label: "Equipe", icon: Users, tone: "emerald", ownerOnly: true },
];

const RAIL_STORAGE_KEY = "cms.rail.expanded";
const DEPLOY_POLL_INTERVAL_MS = 5_000;

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "owner" | "editor";
}

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function pendingSummaryText(count: number): string {
  if (count === 0) return "Tudo publicado";
  if (count === 1) return "1 alteração pendente";
  return `${count} alterações pendentes`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MS";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function getTodayCuiabaLabel(): string {
  try {
    const formatted = new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Cuiaba",
      weekday: "short",
      day: "numeric",
      month: "short",
    })
      .format(new Date())
      .replaceAll(".", "");
    return `Hoje, ${formatted}`;
  } catch {
    return "";
  }
}

function deriveSectionLabel(pathname: string): string {
  if (pathname === "/") return "Início";
  if (pathname.startsWith("/paginas")) return "Páginas";
  if (pathname.startsWith("/eventos")) return "Eventos";
  if (pathname.startsWith("/anuncios")) return "Anúncios";
  if (pathname.startsWith("/midia")) return "Mídia";
  if (pathname.startsWith("/historico")) return "Histórico";
  if (pathname.startsWith("/equipe")) return "Equipe";
  return "CMS";
}

export function AdminShell({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: CurrentUser | null;
}) {
  const pathname = usePathname();
  const [railExpanded, setRailExpanded] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(initialUser);
  const [signingOut, setSigningOut] = useState(false);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewView | null>(null);
  const [deployStatus, setDeployStatus] = useState<DeployStatusView | null>(
    null,
  );
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [shellOffline, setShellOffline] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");
  const [rechecking, setRechecking] = useState(false);

  useEffect(() => {
    setTodayLabel(getTodayCuiabaLabel());
    try {
      setRailExpanded(window.localStorage.getItem(RAIL_STORAGE_KEY) === "1");
    } catch {
      // ignore storage access errors
    }
  }, []);

  const toggleRail = useCallback(() => {
    setRailExpanded((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(RAIL_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore storage access errors
      }
      return next;
    });
  }, []);

  const loadShellData = useCallback(async () => {
    try {
      const [meRes, overviewRes] = await Promise.all([
        fetch("/api/v1/admin/me", { cache: "no-store" }),
        fetch("/api/v1/admin/overview", { cache: "no-store" }),
      ]);

      if (
        meRes.status === 401 ||
        meRes.status === 403 ||
        overviewRes.status === 401 ||
        overviewRes.status === 403
      ) {
        setUnauthenticated(true);
        setUser(null);
        setOverview(null);
        setDeployStatus(null);
        return;
      }

      setUnauthenticated(false);
      setShellOffline(false);

      if (meRes.ok) {
        const mePayload = await safeJson<{ user?: CurrentUser }>(meRes);
        if (mePayload?.user) setUser(mePayload.user);
      }

      if (overviewRes.ok) {
        const overviewPayload = await safeJson<{
          overview?: AdminOverviewView;
        }>(overviewRes);
        if (overviewPayload?.overview) {
          setOverview(overviewPayload.overview);
          if (overviewPayload.overview.deployStatus) {
            setDeployStatus(overviewPayload.overview.deployStatus);
          } else if (overviewPayload.overview.lastPublishJob?.status === "failed") {
            setDeployStatus({
              state: "failed",
              jobId: overviewPayload.overview.lastPublishJob.id,
              triggeredAt: overviewPayload.overview.lastPublishJob.createdAt,
              liveBuiltAt: null,
              checkedAt: new Date().toISOString(),
              estimated: false,
            });
          } else if (overviewPayload.overview.lastPublishJob?.status === "triggered") {
            setDeployStatus({
              state: "live",
              jobId: overviewPayload.overview.lastPublishJob.id,
              triggeredAt: overviewPayload.overview.lastPublishJob.createdAt,
              liveBuiltAt:
                overviewPayload.overview.lastPublishJob.completedAt ??
                overviewPayload.overview.lastPublishJob.createdAt,
              checkedAt: new Date().toISOString(),
              estimated: false,
            });
          } else {
            setDeployStatus({
              state: "idle",
              jobId: null,
              triggeredAt: null,
              liveBuiltAt: null,
              checkedAt: new Date().toISOString(),
              estimated: false,
            });
          }
        }
      }
    } catch {
      setShellOffline(true);
    }
  }, []);

  const pollDeployStatus = useCallback(
    async (options?: { refresh?: boolean; signal?: AbortSignal }) => {
      try {
        const qs = options?.refresh ? "?refresh=1" : "";
        const response = await fetch(`/api/v1/admin/publish/status${qs}`, {
          cache: "no-store",
          signal: options?.signal,
        });
        if (!response.ok) return;
        const payload = await safeJson<{
          deployStatus?: DeployStatusView;
          lastPublishJob?: PublishJobView | null;
        }>(response);
        if (!payload?.deployStatus) return;

        setDeployStatus(payload.deployStatus);
        if (payload.lastPublishJob !== undefined) {
          setOverview((prev) =>
            prev
              ? {
                  ...prev,
                  lastPublishJob: payload.lastPublishJob ?? null,
                  lastDeployFailed: payload.deployStatus?.state === "failed",
                  deployStatus: payload.deployStatus!,
                }
              : prev,
          );
        }

        if (payload.deployStatus.state === "live") {
          window.dispatchEvent(new CustomEvent("cms:published"));
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    },
    [],
  );

  async function handleManualRecheck() {
    setRechecking(true);
    try {
      await pollDeployStatus({ refresh: true });
    } finally {
      setRechecking(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
    } finally {
      window.location.assign("/login");
    }
  }

  useEffect(() => {
    void loadShellData();
  }, [loadShellData, pathname]);

  useEffect(() => {
    if (deployStatus?.state !== "publishing" || unauthenticated) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      void pollDeployStatus({ signal: controller.signal });
    }, DEPLOY_POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, [deployStatus?.state, pollDeployStatus, unauthenticated]);

  useEffect(() => {
    const onPendingChanged = () => {
      void loadShellData();
    };
    const onOpenPublish = () => {
      setPublishError(null);
      setPublishOpen(true);
    };

    window.addEventListener("cms:pending-changed", onPendingChanged);
    window.addEventListener("cms:open-publish-dialog", onOpenPublish);
    return () => {
      window.removeEventListener("cms:pending-changed", onPendingChanged);
      window.removeEventListener("cms:open-publish-dialog", onOpenPublish);
    };
  }, [loadShellData]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const desktop = matchMedia("(min-width: 1024px)");
    const close = () => setMobileMenuOpen(false);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [mobileMenuOpen]);

  async function handleConfirmPublish() {
    setPublishing(true);
    setPublishError(null);
    try {
      const response = await fetch("/api/v1/admin/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
      });
      const payload = (await response.json().catch(() => null)) as
        | (PublishSiteResult & { error?: { message?: string } })
        | null;

      if (!response.ok || !payload?.job) {
        throw new Error(
          payload?.error?.message ??
            "Não foi possível publicar as alterações agora.",
        );
      }

      setDeployStatus({
        state: "publishing",
        jobId: payload.job.id,
        triggeredAt: payload.job.createdAt,
        liveBuiltAt: null,
        checkedAt: new Date().toISOString(),
        estimated: false,
      });

      setPublishOpen(false);
      await loadShellData();
      window.dispatchEvent(new CustomEvent("cms:published"));
    } catch (error) {
      setPublishError(
        error instanceof Error
          ? error.message
          : "Não foi possível publicar as alterações agora.",
      );
    } finally {
      setPublishing(false);
    }
  }

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.ownerOnly || user?.role === "owner"),
    [user?.role],
  );

  const pendingCount = overview?.pendingCount ?? 0;
  const eventsPendingRebuild = overview?.eventsPendingRebuild ?? 0;
  const hasPendingChanges = pendingCount > 0 || eventsPendingRebuild > 0;
  const lastDeployFailed =
    overview?.lastDeployFailed === true || deployStatus?.state === "failed";
  const isUpdatingSite = publishing || deployStatus?.state === "publishing";
  const livePublishedTime =
    deployStatus?.state === "live"
      ? formatCuiabaTime(
          deployStatus.liveBuiltAt ??
            deployStatus.triggeredAt ??
            overview?.lastPublishJob?.createdAt ??
            null,
        )
      : null;

  const sectionLabel = deriveSectionLabel(pathname);

  function renderPublishStatus() {
    if (unauthenticated) {
      return (
        <Link
          href="/login"
          className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-[#ffd500] hover:underline"
        >
          <LogIn className="size-3.5" aria-hidden="true" />
          Entrar
        </Link>
      );
    }

    if (shellOffline) {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-red-300">
          <span className="size-2 rounded-full bg-red-400" aria-hidden="true" />
          Sem conexão
        </span>
      );
    }

    if (lastDeployFailed) {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-red-300 tabular-nums">
          <span className="size-2 rounded-full bg-red-400" aria-hidden="true" />
          Falha na publicação
        </span>
      );
    }

    if (isUpdatingSite) {
      return (
        <span
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#ffd500]"
        >
          <Loader2
            className="size-3.5 animate-spin text-[#ffd500]"
            aria-hidden="true"
          />
          Atualizando site...
        </span>
      );
    }

    if (pendingCount > 0) {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#ffd500] tabular-nums">
          <span
            className="size-2 rounded-full bg-[#ffd500]"
            aria-hidden="true"
          />
          {pendingSummaryText(pendingCount)}
        </span>
      );
    }

    if (eventsPendingRebuild > 0) {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#ffd500] tabular-nums">
          <span
            className="size-2 rounded-full bg-[#ffd500]"
            aria-hidden="true"
          />
          Eventos pendentes
        </span>
      );
    }

    if (deployStatus?.state === "timeout") {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#ffd500]">
          <span
            className="size-2 rounded-full bg-[#ffd500]"
            aria-hidden="true"
          />
          <span>Aguardando confirmação</span>
          <button
            type="button"
            onClick={() => void handleManualRecheck()}
            disabled={rechecking}
            aria-label="Verificar status da publicação"
            className="inline-flex size-6 items-center justify-center rounded-md text-[#9e9ea9] transition-colors hover:bg-white/[0.08] hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw
              className={cn("size-3", rechecking && "animate-spin")}
              aria-hidden="true"
            />
          </button>
        </span>
      );
    }

    if (livePublishedTime) {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#9e9ea9] tabular-nums">
          <span
            className="size-2 rounded-full bg-emerald-400"
            aria-hidden="true"
          />
          {`Publicado às ${livePublishedTime}`}
        </span>
      );
    }

    if (overview) {
      return (
        <span className="inline-flex items-center gap-2 text-xs font-medium text-[#9e9ea9]">
          <span
            className="size-2 rounded-full bg-emerald-400"
            aria-hidden="true"
          />
          Tudo publicado
        </span>
      );
    }

    return null;
  }

  return (
    <TooltipProvider delayDuration={120}>
      <div className="flex min-h-screen w-full text-foreground">
        {/* Rail lateral colapsável em vidro fosco */}
        <aside
          className={cn(
            "glass-frosted sticky top-0 hidden h-screen shrink-0 flex-col rounded-none border-y-0 border-l-0 transition-[width] duration-200 lg:flex",
            railExpanded ? "w-[232px]" : "w-[76px]",
          )}
        >
          <div
            className={cn(
              "flex h-16 shrink-0 items-center border-b border-white/[0.08] px-3",
              railExpanded ? "justify-between px-4" : "justify-center",
            )}
          >
            <Link
              href="/"
              aria-label="Início — Missão Servos"
              className={cn(
                "flex items-center gap-2.5 rounded-[12px] focus-visible:ring-2 focus-visible:ring-ring",
                !railExpanded && "justify-center",
              )}
            >
              <GlassIcon icon={LayoutDashboard} tone="gold" size="sm" />
              {railExpanded && (
                <span className="truncate text-sm font-bold tracking-[-0.02em] text-[#f5f6fa]">
                  Missão Servos
                </span>
              )}
            </Link>

            {railExpanded && (
              <button
                type="button"
                onClick={toggleRail}
                aria-label="Recolher menu lateral"
                className="inline-flex size-8 items-center justify-center rounded-[9px] text-[#9da3b4] transition-colors hover:bg-white/[0.08] hover:text-foreground"
              >
                <ChevronsLeft className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {!railExpanded && (
            <div className="flex justify-center pt-3">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={toggleRail}
                    aria-label="Expandir menu lateral"
                    className="inline-flex size-8 items-center justify-center rounded-[9px] text-[#9da3b4] transition-colors hover:bg-white/[0.08] hover:text-foreground"
                  >
                    <ChevronsRight className="size-4" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Expandir menu</TooltipContent>
              </Tooltip>
            </div>
          )}

          <nav
            aria-label="Navegação principal do painel"
            className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-4"
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item.href);
              const linkNode = (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={!railExpanded ? item.label : undefined}
                  className={cn(
                    "flex h-11 items-center rounded-[13px] text-sm font-medium transition-all duration-150",
                    railExpanded
                      ? "gap-3 px-3"
                      : "mx-auto w-11 justify-center",
                    active
                      ? "glass-clear text-[#f5f6fa] font-semibold"
                      : "text-[#9da3b4] hover:bg-white/[0.06] hover:text-[#f5f6fa]",
                  )}
                >
                  {active ? (
                    <GlassIcon icon={Icon} tone={item.tone} size="xs" />
                  ) : (
                    <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                  )}
                  {railExpanded && <span className="truncate">{item.label}</span>}
                </Link>
              );

              if (railExpanded) return linkNode;

              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            })}
          </nav>

          <div className="border-t border-white/[0.06] p-3">
            {user ? (
              <div className="flex flex-col gap-2">
                {railExpanded ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] px-2 py-1.5">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#1e1e24] text-xs font-semibold text-[#f4f4f6]">
                      {getInitials(user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#f4f4f6]">
                        {user.name}
                      </p>
                      <p className="truncate text-[0.7rem] text-[#8d8d98]">
                        {user.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="mx-auto inline-flex size-9 items-center justify-center rounded-full bg-[#1e1e24] text-xs font-semibold text-[#f4f4f6]">
                        {getInitials(user.name)}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {user.name}
                    </TooltipContent>
                  </Tooltip>
                )}

                {railExpanded ? (
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signingOut}
                    className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm font-medium text-[#9e9ea9] transition-colors hover:bg-white/[0.06] hover:text-foreground disabled:opacity-50"
                  >
                    {signingOut ? (
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <LogOut className="size-4" aria-hidden="true" />
                    )}
                    Sair
                  </button>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        disabled={signingOut}
                        aria-label="Sair"
                        className="mx-auto inline-flex size-10 items-center justify-center rounded-[10px] text-[#9e9ea9] transition-colors hover:bg-white/[0.06] hover:text-foreground disabled:opacity-50"
                      >
                        {signingOut ? (
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <LogOut className="size-[18px]" aria-hidden="true" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right">Sair</TooltipContent>
                  </Tooltip>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                aria-label="Entrar"
                className={cn(
                  "flex h-10 items-center rounded-[10px] text-sm font-medium text-[#9e9ea9] hover:bg-white/[0.06] hover:text-foreground",
                  railExpanded ? "gap-2.5 px-3" : "mx-auto w-10 justify-center",
                )}
              >
                <LogIn className="size-4" aria-hidden="true" />
                {railExpanded && <span>Entrar</span>}
              </Link>
            )}
          </div>
        </aside>

        {/* Gaveta mobile */}
        <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <DialogContent showCloseButton={false} aria-describedby={undefined}
            onCloseAutoFocus={(event) => { event.preventDefault(); menuButton.current?.focus(); }}
            className="menu-drawer">
            <DialogTitle className="sr-only">Menu do painel</DialogTitle>
              <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
                <Link
                  href="/"
                  className="flex items-center gap-2.5"
                >
                  <GlassIcon icon={LayoutDashboard} tone="gold" size="sm" />
                  <span className="text-sm font-bold tracking-[-0.02em]">
                    Missão Servos
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fechar menu lateral"
                  className="inline-flex size-10 items-center justify-center rounded-[10px] text-[#9da3b4] hover:bg-white/[0.08] hover:text-foreground"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label="Navegação mobile do painel" onClick={(event) => { if ((event.target as Element).closest("a")) setMobileMenuOpen(false); }}
                className="flex flex-1 flex-col gap-1.5 px-3 py-4"
              >
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-[44px] items-center gap-3 rounded-[13px] px-3.5 text-sm font-medium transition-colors",
                        active
                          ? "glass-clear font-semibold text-[#f5f6fa]"
                          : "text-[#9da3b4] hover:bg-white/[0.06] hover:text-foreground",
                      )}
                    >
                      {active ? (
                        <GlassIcon icon={Icon} tone={item.tone} size="xs" />
                      ) : (
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-white/[0.06] p-4">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#1e1e24] text-xs font-semibold">
                        {getInitials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-[#9e9ea9]">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] border border-white/10 px-3 text-sm font-medium text-[#c9c9d2] hover:bg-white/[0.06] disabled:opacity-50"
                    >
                      {signingOut ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <LogOut className="size-4" aria-hidden="true" />
                      )}
                      Sair
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="flex min-h-[44px] items-center gap-2 rounded-[10px] px-3 text-sm font-medium text-[#c9c9d2] hover:bg-white/[0.06]"
                  >
                    <LogIn className="size-4" aria-hidden="true" />
                    Entrar
                  </Link>
                )}
              </div>
            </DialogContent>
        </Dialog>

        {/* Área principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass-clear sticky top-0 z-30 flex h-16 items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                ref={menuButton} aria-expanded={mobileMenuOpen} aria-haspopup="dialog" onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir menu lateral"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-white/10 text-foreground hover:bg-white/[0.06] lg:hidden"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>

              <div className="flex min-w-0 items-baseline gap-3">
                <span className="truncate text-sm font-semibold text-[#f4f4f6]">
                  {sectionLabel}
                </span>
                {todayLabel && (
                  <span className="hidden text-xs text-[#8d8d98] tabular-nums sm:inline">
                    {todayLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 sm:gap-4">
              <div className="hidden sm:flex">{renderPublishStatus()}</div>

              {!unauthenticated && (
                <Button
                  type="button"
                  variant={
                    hasPendingChanges || lastDeployFailed
                      ? "default"
                      : "secondary"
                  }
                  size="sm"
                  disabled={publishing}
                  onClick={() => {
                    setPublishError(null);
                    setPublishOpen(true);
                  }}
                  className={cn(
                    "h-9 px-3.5",
                    hasPendingChanges || lastDeployFailed
                      ? "font-semibold"
                      : "border border-white/10 text-[#e4e4e7]",
                  )}
                >
                  {isUpdatingSite ? (
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send className="size-3.5" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">Publicar no Site</span>
                  <span className="sm:hidden">Publicar</span>
                </Button>
              )}
            </div>
          </header>

          {/* Barra compacta de status no mobile */}
          <div className="flex items-center justify-between border-b border-white/[0.05] px-4 py-2 sm:hidden">
            {renderPublishStatus()}
          </div>

          <div className="panel-body min-w-0 flex-1">{children}</div>
          <div id="panel-notices" />
        </div>

        <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Publicar alterações</DialogTitle>
              <DialogDescription>
                {pendingCount > 0
                  ? `${pendingSummaryText(pendingCount)} para enviar ao site público.`
                  : "Solicitar uma nova atualização do site público."}
              </DialogDescription>
            </DialogHeader>

            {overview && pendingCount > 0 && (
              <div className="glass-clear max-h-56 space-y-2 overflow-y-auto rounded-[14px] p-3 text-sm">
                {overview.pendingBlocks.map((block) => {
                  const pageMeta =
                    PAGE_CATALOG[block.pageKey as keyof typeof PAGE_CATALOG];
                  const pageLabel = pageMeta?.label ?? block.pageKey;
                  const blockLabel =
                    block.title?.trim() || pageMeta?.blockLabels[block.blockKey] || block.blockKey;
                  return (
                    <div
                      key={`${block.pageKey}.${block.blockKey}`}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium text-[#f4f4f6]">
                        {pageLabel} · {blockLabel}
                      </span>
                      <Badge variant="secondary">Seção</Badge>
                    </div>
                  );
                })}
                {overview.pendingAds.map((ad) => (
                  <div
                    key={ad.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate font-medium text-[#f4f4f6]">
                      {ad.label}
                    </span>
                    <Badge variant="outline">
                      {ad.isVisible ? "Visível" : "Oculto"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            {publishError && (
              <Alert variant="destructive">
                <AlertTitle>Falha na publicação</AlertTitle>
                <AlertDescription>{publishError}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPublishOpen(false)}
                disabled={publishing}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={() => void handleConfirmPublish()}
                disabled={publishing}
              >
                {publishing ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                Confirmar publicação
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
