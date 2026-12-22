"use client";

import {
  Calendar,
  CheckCircle2,
  FileText,
  History,
  Images,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  Send,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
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
import { PAGE_CATALOG } from "@/components/editor/block-catalog";
import { formatCuiabaTime, safeJson } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AdminOverviewView,
  PublishSiteResult,
} from "@/modules/publishing/service";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Início", icon: LayoutDashboard },
  { href: "/paginas", label: "Páginas", icon: FileText },
  { href: "/anuncios", label: "Anúncios", icon: Megaphone },
  { href: "/eventos", label: "Eventos", icon: Calendar },
  { href: "/midia", label: "Mídia", icon: Images },
  { href: "/historico", label: "Histórico", icon: History },
  { href: "/equipe", label: "Equipe", icon: Users, ownerOnly: true },
];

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
  if (count === 1) return "1 alteração aguardando publicação";
  return `${count} alterações aguardando publicação`;
}

export function AdminShell({
  children,
  initialUser = null,
}: {
  children: ReactNode;
  initialUser?: CurrentUser | null;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(initialUser);
  const [signingOut, setSigningOut] = useState(false);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewView | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);
  const [shellOffline, setShellOffline] = useState(false);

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
        if (overviewPayload?.overview) setOverview(overviewPayload.overview);
      }
    } catch {
      setShellOffline(true);
    }
  }, []);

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
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  async function handleConfirmPublish() {
    setPublishing(true);
    setPublishError(null);
    setPublishFeedback(null);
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
            "Não foi possível publicar as alterações agora. Tente novamente.",
        );
      }

      if (payload.debounced) {
        setPublishFeedback(
          `Já existe uma publicação recente em andamento. Aguarde cerca de ${payload.retryAfterSeconds}s antes de enviar outra.`,
        );
      } else {
        setPublishFeedback(
          "Publicação iniciada com sucesso. O site público será atualizado em instantes.",
        );
      }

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

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || user?.role === "owner",
  );
  const pendingCount = overview?.pendingCount ?? 0;
  const eventsPendingRebuild = overview?.eventsPendingRebuild ?? 0;
  const lastDeployFailed = overview?.lastDeployFailed === true;
  const lastPublishedTime =
    overview?.lastPublishJob?.status === "triggered"
      ? formatCuiabaTime(overview.lastPublishJob.createdAt)
      : null;

  return (
    <div className="flex min-h-screen w-full bg-[var(--gray-bg)]">
      {/* Sidebar fixa no desktop */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[var(--black)] text-[var(--white)] lg:flex">
        <div className="border-b border-white/10 px-6 py-6">
          <Link
            href="/"
            className="block focus-visible:outline-2 focus-visible:outline-[var(--yellow)]"
          >
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[var(--yellow)]">
              Missão Servos
            </p>
            <p className="mt-1 text-lg font-extrabold tracking-[-0.02em] text-[var(--white)]">
              Painel Editorial
            </p>
          </Link>
        </div>

        <nav
          aria-label="Navegação principal do painel"
          className="flex flex-1 flex-col gap-1 px-3 py-5"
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
                  "flex min-h-[44px] items-center gap-3 rounded-[5px] px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--yellow)] font-bold text-[var(--black)]"
                    : "text-white/80 hover:bg-white/10 hover:text-[var(--white)]",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-4">
          {user ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="truncate text-sm font-semibold text-[var(--white)]">
                  {user.name}
                </p>
                <p className="truncate text-xs text-white/60">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-[5px] border border-white/15 px-3 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-[var(--white)] disabled:opacity-60"
              >
                {signingOut ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="size-4" aria-hidden="true" />
                )}
                Sair
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex min-h-[44px] items-center gap-2 rounded-[5px] px-3 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-[var(--white)]"
            >
              <LogIn className="size-4" aria-hidden="true" />
              Entrar no painel
            </Link>
          )}
        </div>
      </aside>

      {/* Gaveta mobile */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu do painel"
        >
          <button
            type="button"
            className="fixed inset-0 bg-black/60"
            aria-label="Fechar menu"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-[var(--black)] text-[var(--white)]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[var(--yellow)]">
                  Missão Servos
                </p>
                <p className="text-base font-extrabold">Painel Editorial</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu lateral"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-white/80 hover:bg-white/10"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Navegação mobile do painel"
              className="flex flex-1 flex-col gap-1 px-3 py-4"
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
                      "flex min-h-[44px] items-center gap-3 rounded-[5px] px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--yellow)] font-bold text-[var(--black)]"
                        : "text-white/80 hover:bg-white/10 hover:text-[var(--white)]",
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-white/10 px-4 py-4">
              {user ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-white/60">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signingOut}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-[5px] border border-white/15 px-3 text-sm font-medium text-white/85 hover:bg-white/10 disabled:opacity-60"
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
                  className="flex min-h-[44px] items-center gap-2 rounded-[5px] px-3 text-sm font-medium text-white/80 hover:bg-white/10"
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  Entrar no painel
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-b border-[var(--border-light)] bg-[var(--white)] px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu lateral"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] border border-[var(--border-light)] text-[var(--black)] hover:border-[var(--black)] lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>

            {unauthenticated ? (
              <Link
                href="/login"
                className="inline-flex min-h-[36px] items-center gap-2 text-xs font-semibold text-[var(--accent-on-light)] hover:text-[var(--black)]"
              >
                <LogIn className="size-3.5" aria-hidden="true" />
                Entre para gerenciar e publicar o site
              </Link>
            ) : shellOffline ? (
              <Badge variant="destructive">
                Sem conexão com o servidor
              </Badge>
            ) : lastDeployFailed ? (
              <Badge variant="destructive" className="tabular-nums">
                Última atualização falhou — clique em Publicar novamente
              </Badge>
            ) : pendingCount > 0 ? (
              <Badge variant="default" className="tabular-nums">
                {pendingSummaryText(pendingCount)}
              </Badge>
            ) : eventsPendingRebuild > 0 ? (
              <Badge variant="default" className="tabular-nums">
                Eventos alterados aguardando publicação
              </Badge>
            ) : (
              <Badge variant="secondary" className="tabular-nums">
                {lastPublishedTime
                  ? `Publicado às ${lastPublishedTime}`
                  : overview
                    ? "Tudo publicado"
                    : "Painel ativo"}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!unauthenticated && (
              <Button
                type="button"
                onClick={() => {
                  setPublishError(null);
                  setPublishOpen(true);
                }}
                className="min-h-[44px] bg-[var(--yellow)] px-4 font-bold text-[var(--black)] hover:bg-[#e8c200]"
              >
                <Send className="size-4" aria-hidden="true" />
                Publicar no Site
              </Button>
            )}
          </div>
        </header>

        {publishFeedback && (
          <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-6">
            <Alert className="border-[var(--border-light)] bg-[var(--white)]">
              <CheckCircle2
                className="size-4 text-[var(--accent-on-light)]"
                aria-hidden="true"
              />
              <AlertTitle>Publicação</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>{publishFeedback}</span>
                <button
                  type="button"
                  onClick={() => setPublishFeedback(null)}
                  className="text-xs font-semibold underline"
                >
                  Dispensar
                </button>
              </AlertDescription>
            </Alert>
          </div>
        )}

        <div className="min-w-0 flex-1">{children}</div>
      </div>

      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publicar alterações no site</DialogTitle>
            <DialogDescription>
              {pendingCount > 0
                ? `${pendingSummaryText(pendingCount)}. Ao confirmar, todas as edições salvas em rascunho serão enviadas para o site público.`
                : "Não há rascunhos pendentes no momento. Você ainda pode solicitar uma atualização do site público se necessário."}
            </DialogDescription>
          </DialogHeader>

          {overview && pendingCount > 0 && (
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-[5px] border border-[var(--border-light)] bg-[#fbfaf7] p-3 text-sm">
              {overview.pendingBlocks.map((block) => {
                const pageMeta =
                  PAGE_CATALOG[block.pageKey as keyof typeof PAGE_CATALOG];
                const pageLabel = pageMeta?.label ?? block.pageKey;
                const blockLabel =
                  pageMeta?.blockLabels[block.blockKey] ?? block.blockKey;
                return (
                  <div
                    key={`${block.pageKey}.${block.blockKey}`}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-[var(--black)]">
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
                  <span className="font-medium text-[var(--black)]">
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

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPublishOpen(false)}
              disabled={publishing}
              className="min-h-[44px]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmPublish()}
              disabled={publishing}
              className="min-h-[44px] bg-[var(--yellow)] font-bold text-[var(--black)] hover:bg-[#e8c200]"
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
  );
}
