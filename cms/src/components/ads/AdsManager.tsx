"use client";

import type { AdFormat, MediaAsset } from "@missao-servos/contracts";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Pencil,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  MEDIA_ASPECT_CLASSES,
  type MediaAspectPreset,
} from "@/components/media/focal-point";
import { MediaPicker } from "@/components/media/MediaPicker";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { safeJson } from "@/lib/formatters";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes";

interface AdminAdSlot {
  id: string;
  pageKey: string;
  label: string;
  format: AdFormat;
  isVisible: boolean;
  publishedIsVisible: boolean;
  mediaId: string;
  media: {
    id: string;
    publicUrl: string;
    width: number | null;
    height: number | null;
    altDefault: string;
  };
  alt: string;
  ariaLabel: string;
  href: string;
  external: boolean;
  objectPosition: string;
  startsAt: string | null;
  endsAt: string | null;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; ads: AdminAdSlot[] };

const FORMAT_META: Record<
  AdFormat,
  { label: string; dimensions: string; aspect: MediaAspectPreset }
> = {
  leaderboard: {
    label: "Horizontal largo",
    dimensions: "1200×400 px",
    aspect: "3:1",
  },
  wide: { label: "Horizontal duplo", dimensions: "900×400 px", aspect: "16:9" },
  portrait: {
    label: "Vertical lateral",
    dimensions: "1080×1350 px",
    aspect: "4:5",
  },
  rect: { label: "Lateral retangular", dimensions: "640×360 px", aspect: "16:9" },
  square: { label: "Quadrado", dimensions: "600×600 px", aspect: "1:1" },
};

function toCuiabaDateInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function fromCuiabaDateInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  return `${trimmed}T12:00:00Z`;
}

export function AdsManager() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [editingAd, setEditingAd] = useState<AdminAdSlot | null>(null);
  const [editMedia, setEditMedia] = useState<AdminAdSlot["media"] | null>(null);
  const [editMediaId, setEditMediaId] = useState("");
  const [editObjectPosition, setEditObjectPosition] = useState("50% 50%");
  const [editAlt, setEditAlt] = useState("");
  const [editAriaLabel, setEditAriaLabel] = useState("");
  const [editHref, setEditHref] = useState("");
  const [editExternal, setEditExternal] = useState(false);
  const [editIsVisible, setEditIsVisible] = useState(true);
  const [editStartsAt, setEditStartsAt] = useState("");
  const [editEndsAt, setEditEndsAt] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  useUnsavedChangesGuard(editingAd !== null);

  const loadAds = useCallback(async (signal?: AbortSignal) => {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/v1/admin/ads", {
        signal,
        cache: "no-store",
      });
      if (res.status === 401) {
        setState({ status: "unauthenticated" });
        return;
      }

      const payload = await safeJson<{
        ads?: AdminAdSlot[];
        error?: { message?: string };
      }>(res);

      if (!res.ok || !payload?.ads) {
        setState({
          status: "error",
          message:
            payload?.error?.message ??
            "Não foi possível carregar os anúncios agora.",
        });
        return;
      }

      setState({ status: "ready", ads: payload.ads });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setState({
        status: "error",
        message: "Erro de conexão ao carregar os anúncios.",
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAds(controller.signal);
    return () => controller.abort();
  }, [loadAds]);

  function openEditor(ad: AdminAdSlot) {
    setEditingAd(ad);
    setEditMedia(ad.media);
    setEditMediaId(ad.mediaId);
    setEditObjectPosition(ad.objectPosition);
    setEditAlt(ad.alt);
    setEditAriaLabel(ad.ariaLabel);
    setEditHref(ad.href);
    setEditExternal(ad.external);
    setEditIsVisible(ad.isVisible);
    setEditStartsAt(toCuiabaDateInput(ad.startsAt));
    setEditEndsAt(toCuiabaDateInput(ad.endsAt));
    setEditError(null);
  }

  async function handleToggleVisibility(ad: AdminAdSlot, nextVisible: boolean) {
    setTogglingId(ad.id);
    setFeedback(null);

    try {
      const res = await fetch(
        `/api/v1/admin/ads/${encodeURIComponent(ad.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isVisible: nextVisible,
            mediaId: ad.mediaId,
            alt: ad.alt,
            ariaLabel: ad.ariaLabel,
            href: ad.href,
            external: ad.external,
            objectPosition: ad.objectPosition,
            startsAt: ad.startsAt,
            endsAt: ad.endsAt,
          }),
        },
      );

      const payload = await safeJson<{
        ad?: AdminAdSlot;
        error?: { message?: string };
      }>(res);

      if (!res.ok || !payload?.ad) {
        setFeedback({
          type: "error",
          message:
            payload?.error?.message ??
            "Não foi possível alterar a visibilidade do anúncio.",
        });
        return;
      }

      setState((prev) =>
        prev.status === "ready"
          ? {
              ...prev,
              ads: prev.ads.map((item) =>
                item.id === payload.ad!.id ? payload.ad! : item,
              ),
            }
          : prev,
      );
      setFeedback({
        type: "success",
        message: nextVisible
          ? `"${ad.label}" marcado como visível no rascunho.`
          : `"${ad.label}" ocultado no rascunho. Ao publicar, o espaço será recolhido sem deixar buraco.`,
      });
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao salvar alteração.",
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleSaveEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingAd) return;
    setEditError(null);

    const startsIso = fromCuiabaDateInput(editStartsAt);
    const endsIso = fromCuiabaDateInput(editEndsAt);
    if (
      startsIso &&
      endsIso &&
      Date.parse(endsIso) < Date.parse(startsIso)
    ) {
      setEditError("A data final não pode ser anterior à data inicial.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        `/api/v1/admin/ads/${encodeURIComponent(editingAd.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isVisible: editIsVisible,
            mediaId: editMediaId,
            alt: editAlt.trim(),
            ariaLabel: editAriaLabel.trim(),
            href: editHref.trim(),
            external: editExternal,
            objectPosition: editObjectPosition,
            startsAt: startsIso,
            endsAt: endsIso,
          }),
        },
      );

      const payload = await safeJson<{
        ad?: AdminAdSlot;
        error?: { message?: string };
      }>(res);

      if (!res.ok || !payload?.ad) {
        setEditError(
          payload?.error?.message ?? "Não foi possível salvar o anúncio.",
        );
        return;
      }

      setState((prev) =>
        prev.status === "ready"
          ? {
              ...prev,
              ads: prev.ads.map((item) =>
                item.id === payload.ad!.id ? payload.ad! : item,
              ),
            }
          : prev,
      );
      setEditingAd(null);
      setFeedback({
        type: "success",
        message: `Rascunho de "${payload.ad.label}" salvo.`,
      });
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
    } catch {
      setEditError("Erro de conexão ao salvar o anúncio.");
    } finally {
      setSaving(false);
    }
  }

  function handleMediaSelected(selection: {
    asset: MediaAsset;
    objectPosition: string;
  }) {
    setEditMediaId(selection.asset.id);
    setEditMedia({
      id: selection.asset.id,
      publicUrl: selection.asset.publicUrl,
      width: selection.asset.width,
      height: selection.asset.height,
      altDefault: selection.asset.altDefault,
    });
    setEditObjectPosition(selection.objectPosition);
    if (!editAlt.trim() && selection.asset.altDefault) {
      setEditAlt(selection.asset.altDefault);
    }
  }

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
            Anúncios e banners
          </h1>
          <p className="mt-1.5 max-w-[62ch] text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
            Ligue ou oculte cada espaço de campanha, troque a arte e defina
            períodos opcionais de exibição.
          </p>
        </div>
        <Button asChild variant="outline" className="min-h-[44px]">
          <Link href="/midia">Biblioteca de mídia</Link>
        </Button>
      </header>

      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "destructive" : "default"}
          className={
            feedback.type === "success"
              ? "border-[var(--border-light)] bg-[var(--success-bg)] text-[var(--success)]"
              : undefined
          }
        >
          {feedback.type === "success" ? <CheckCircle2 /> : <AlertCircle />}
          <AlertTitle>
            {feedback.type === "success" ? "Rascunho atualizado" : "Atenção"}
          </AlertTitle>
          <AlertDescription className="text-[var(--text-soft)]">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {state.status === "loading" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {state.status === "unauthenticated" && (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert>
              <AlertCircle />
              <AlertTitle>Sessão necessária</AlertTitle>
              <AlertDescription>
                Faça login para editar a visibilidade e as artes dos anúncios.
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
              <AlertTitle>Erro ao carregar anúncios</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadAds()}
              className="min-h-[44px]"
            >
              <RefreshCw className="size-4" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.ads.length === 0 && (
        <Card>
          <CardContent>
            <p className="text-sm text-[var(--text-soft)]">
              Nenhum espaço de anúncio configurado no banco de dados ainda.
            </p>
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.ads.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {state.ads.map((ad) => {
            const meta = FORMAT_META[ad.format];
            const isToggling = togglingId === ad.id;
            return (
              <Card key={ad.id} data-testid={`ad-card-${ad.id}`}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle>{ad.label}</CardTitle>
                      <CardDescription className="mt-1 tabular-nums">
                        {meta.label} · {meta.dimensions}
                      </CardDescription>
                    </div>
                    {ad.hasUnpublishedChanges && (
                      <Badge
                        variant="outline"
                        className="border-[var(--accent-on-light)] text-[var(--accent-on-light)]"
                      >
                        Alteração em rascunho
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-4">
                  <div
                    className={cn(
                      "w-full overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[#141311]",
                      MEDIA_ASPECT_CLASSES[meta.aspect],
                      ad.format === "portrait" && "mx-auto max-w-[220px]",
                    )}
                  >
                    <img
                      src={ad.media.publicUrl}
                      alt={ad.alt}
                      style={{ objectPosition: ad.objectPosition }}
                      className={cn(
                        "h-full w-full object-cover transition-opacity",
                        !ad.isVisible && "opacity-45 grayscale",
                      )}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] p-3.5">
                    <div className="flex flex-col gap-0.5">
                      <Label
                        htmlFor={`toggle-${ad.id}`}
                        className="text-sm font-semibold text-[var(--black)]"
                      >
                        {ad.isVisible ? "Visível no site" : "Oculto no site"}
                      </Label>
                      <span className="text-xs text-[var(--muted)]">
                        Ao ocultar, o espaço é recolhido automaticamente sem
                        deixar buraco.
                      </span>
                    </div>
                    <Switch
                      id={`toggle-${ad.id}`}
                      data-testid={`ad-toggle-${ad.id}`}
                      checked={ad.isVisible}
                      disabled={isToggling}
                      onCheckedChange={(checked) =>
                        void handleToggleVisibility(ad, checked)
                      }
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted)]">
                    <span className="truncate max-w-[240px]">
                      Destino: {ad.href}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openEditor(ad)}
                      className="min-h-[40px]"
                    >
                      <Pencil className="size-3.5" />
                      Editar anúncio
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={editingAd !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setEditingAd(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {editingAd && (
            <>
              <DialogHeader>
                <DialogTitle>Editar {editingAd.label}</DialogTitle>
                <DialogDescription className="tabular-nums">
                  {FORMAT_META[editingAd.format].label} ·{" "}
                  {FORMAT_META[editingAd.format].dimensions}
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={handleSaveEditor}
                noValidate
                className="flex flex-col gap-4"
              >
                {editError && (
                  <Alert variant="destructive">
                    <AlertCircle />
                    <AlertTitle>Verifique os campos</AlertTitle>
                    <AlertDescription>{editError}</AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-col gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--black)]">
                      Arte atual
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPickerOpen(true)}
                      className="min-h-[40px] bg-[var(--white)]"
                    >
                      <ImagePlus className="size-4" />
                      Trocar arte
                    </Button>
                  </div>
                  {editMedia && (
                    <div
                      className={cn(
                        "w-full overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[#141311]",
                        MEDIA_ASPECT_CLASSES[
                          FORMAT_META[editingAd.format].aspect
                        ],
                        editingAd.format === "portrait" && "mx-auto max-w-[180px]",
                      )}
                    >
                      <img
                        src={editMedia.publicUrl}
                        alt={editAlt || editingAd.label}
                        style={{ objectPosition: editObjectPosition }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[5px] border border-[var(--border-light)] p-3">
                  <Label htmlFor="edit-ad-visible" className="font-semibold">
                    {editIsVisible ? "Visível no site" : "Oculto no site"}
                  </Label>
                  <Switch
                    id="edit-ad-visible"
                    checked={editIsVisible}
                    onCheckedChange={setEditIsVisible}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-alt">Texto alternativo (alt)</Label>
                    <Input
                      id="edit-ad-alt"
                      value={editAlt}
                      maxLength={220}
                      onChange={(event) => setEditAlt(event.target.value)}
                      className="min-h-[44px] bg-[var(--white)]"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-aria">
                      Descrição do link (acessibilidade)
                    </Label>
                    <Input
                      id="edit-ad-aria"
                      value={editAriaLabel}
                      maxLength={220}
                      onChange={(event) => setEditAriaLabel(event.target.value)}
                      className="min-h-[44px] bg-[var(--white)]"
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="edit-ad-href">Link de destino</Label>
                  <Input
                    id="edit-ad-href"
                    value={editHref}
                    maxLength={500}
                    placeholder="/cessao.html ou https://..."
                    onChange={(event) => setEditHref(event.target.value)}
                    className="min-h-[44px] bg-[var(--white)]"
                    required
                  />
                  <label className="flex items-center gap-2 text-xs text-[var(--text-soft)]">
                    <input
                      type="checkbox"
                      checked={editExternal}
                      onChange={(event) =>
                        setEditExternal(event.target.checked)
                      }
                      className="size-4 rounded-[5px] accent-[var(--black)]"
                    />
                    Abrir em nova aba
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-starts">
                      Mostrar a partir de (opcional, MT)
                    </Label>
                    <Input
                      id="edit-ad-starts"
                      type="date"
                      value={editStartsAt}
                      onChange={(event) => setEditStartsAt(event.target.value)}
                      className="min-h-[44px] bg-[var(--white)] tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-ends">
                      Ocultar após (opcional, MT)
                    </Label>
                    <Input
                      id="edit-ad-ends"
                      type="date"
                      value={editEndsAt}
                      onChange={(event) => setEditEndsAt(event.target.value)}
                      className="min-h-[44px] bg-[var(--white)] tabular-nums"
                    />
                  </div>
                </div>

                <DialogFooter className="mt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingAd(null)}
                    disabled={saving}
                    className="min-h-[44px]"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] font-semibold"
                  >
                    {saving && <Loader2 className="animate-spin" />}
                    Salvar rascunho
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {editingAd && (
        <MediaPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onSelect={handleMediaSelected}
          defaultFolder="ads"
          allowedKind="image"
          aspect={FORMAT_META[editingAd.format].aspect}
          initialObjectPosition={editObjectPosition}
          title={`Trocar arte — ${editingAd.label}`}
        />
      )}
    </main>
  );
}
