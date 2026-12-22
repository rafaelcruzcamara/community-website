"use client";
import { SafeHrefSchema } from "@missao-servos/contracts";

import type { AdFormat, MediaAsset } from "@missao-servos/contracts";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Megaphone,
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
import { GlassIcon } from "@/components/ui/glass-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { safeJson } from "@/lib/formatters";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes";
import { cn } from "@/lib/utils";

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
  rect: { label: "Retangular", dimensions: "640×360 px", aspect: "16:9" },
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

function AdImage({ src, alt, className, style }: React.ComponentProps<"img">) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  return (
    <div className="relative h-full w-full">
      {status !== "ready" && (
        <span role="status" className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-white">
          {status === "loading" ? "Carregando imagem…" : "Imagem indisponível — " + alt}
        </span>
      )}
      <img
        src={src}
        alt={alt}
        style={style}
        className={cn(className, status !== "ready" && "invisible")}
        onLoad={() => setStatus("ready")}
        onError={() => setStatus("error")}
      />
    </div>
  );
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
  const invalidHref = !!editHref.trim() && !SafeHrefSchema.safeParse(editHref.trim()).success;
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
            "Não foi possível carregar os anúncios.",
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
            "Não foi possível alterar a visibilidade.",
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
          ? `"${ad.label}" ativado no rascunho.`
          : `"${ad.label}" ocultado no rascunho.`,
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
    if (!editingAd || invalidHref) return;
    setEditError(null);

    const startsIso = fromCuiabaDateInput(editStartsAt);
    const endsIso = fromCuiabaDateInput(editEndsAt);
    if (startsIso && endsIso && Date.parse(endsIso) < Date.parse(startsIso)) {
      setEditError("A data final não pode ser anterior à inicial.");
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
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon icon={Megaphone} tone="coral" size="md" />
          <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Anúncios
          </h1>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/midia">Mídia</Link>
        </Button>
      </header>

      {feedback && (
        <Alert floating key={feedback.message} variant={feedback.type === "error" ? "destructive" : "success"}>
          {feedback.type === "success" ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <AlertCircle aria-hidden="true" />
          )}
          <AlertTitle>
            {feedback.type === "success" ? "Atualizado" : "Atenção"}
          </AlertTitle>
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}

      {state.status === "loading" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-[18px]" />
          <Skeleton className="h-64 w-full rounded-[18px]" />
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
          <AlertTitle>Erro ao carregar anúncios</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{state.message}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadAds()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state.status === "ready" && state.ads.length === 0 && (
        <Card>
          <CardContent className="py-10 text-sm text-[#9e9ea9]">
            Nenhum espaço de anúncio configurado.
          </CardContent>
        </Card>
      )}

      {state.status === "ready" && state.ads.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.ads.map((ad) => {
            const meta = FORMAT_META[ad.format];
            const isToggling = togglingId === ad.id;
            return (
              <Card key={ad.id} data-testid={`ad-card-${ad.id}`}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{ad.label}</CardTitle>
                      <CardDescription className="mt-0.5 text-xs tabular-nums">
                        {meta.label} · {meta.dimensions}
                      </CardDescription>
                    </div>
                    {ad.hasUnpublishedChanges && (
                      <Badge variant="default">Rascunho</Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="flex flex-col gap-4">
                  <div
                    className={cn(
                      "w-full overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#101014]",
                      MEDIA_ASPECT_CLASSES[meta.aspect],
                      ad.format === "portrait" && "mx-auto max-w-[200px]",
                    )}
                  >
                    <AdImage
                      key={ad.media.publicUrl}
                      src={ad.media.publicUrl}
                      alt={ad.alt.trim() || ad.media.altDefault || ad.label}
                      style={{ objectPosition: ad.objectPosition }}
                      className={cn(
                        "h-full w-full object-cover transition-opacity",
                        !ad.isVisible && "opacity-35 grayscale",
                      )}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.06] bg-[#101014] px-4 py-3">
                    <Label
                      htmlFor={`toggle-${ad.id}`}
                      className="text-sm font-medium text-[#f4f4f6]"
                    >
                      {ad.isVisible ? "Visível" : "Oculto"}
                    </Label>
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

                  <div className="flex items-center justify-between gap-3 text-xs text-[#8d8d98]">
                    <span className="truncate font-mono">{ad.href}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditor(ad)}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Editar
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
                <DialogTitle>{editingAd.label}</DialogTitle>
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
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>Verifique os campos</AlertTitle>
                    <AlertDescription>{editError}</AlertDescription>
                  </Alert>
                )}

                <div className="flex flex-col gap-3 rounded-[12px] border border-white/[0.07] bg-[#101014] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">Arte</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPickerOpen(true)}
                    >
                      <ImagePlus className="size-3.5" aria-hidden="true" />
                      Trocar arte
                    </Button>
                  </div>
                  {editMedia && (
                    <div
                      className={cn(
                        "w-full overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#0a0a0c]",
                        MEDIA_ASPECT_CLASSES[
                          FORMAT_META[editingAd.format].aspect
                        ],
                        editingAd.format === "portrait" &&
                          "mx-auto max-w-[160px]",
                      )}
                    >
                      <AdImage
                        key={editMedia.publicUrl}
                        src={editMedia.publicUrl}
                        alt={editAlt || editingAd.label}
                        style={{ objectPosition: editObjectPosition }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.07] bg-[#101014] px-4 py-3">
                  <Label htmlFor="edit-ad-visible" className="font-medium">
                    {editIsVisible ? "Visível" : "Oculto"}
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
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-aria">Descrição do link</Label>
                    <Input
                      id="edit-ad-aria"
                      value={editAriaLabel}
                      maxLength={220}
                      onChange={(event) => setEditAriaLabel(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="edit-ad-href">Destino</Label>
                  <Input
                    id="edit-ad-href" aria-invalid={invalidHref} aria-describedby={invalidHref ? "ad-link-error" : undefined}
                    value={editHref}
                    maxLength={500}
                    placeholder="/cessao.html ou https://..."
                    onChange={(event) => setEditHref(event.target.value)}
                    required
                  />
                  {invalidHref && <p className="field-error" role="alert" id="ad-link-error">Use um caminho iniciado por / ou um endereço HTTPS válido.</p>}
                  <label className="flex items-center gap-2 text-xs text-[#9e9ea9]">
                    <input
                      type="checkbox"
                      checked={editExternal}
                      onChange={(event) =>
                        setEditExternal(event.target.checked)
                      }
                      className="size-4 rounded accent-[#ffd500]"
                    />
                    Abrir em nova aba
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-starts">Mostrar a partir de</Label>
                    <Input
                      id="edit-ad-starts"
                      type="date"
                      value={editStartsAt}
                      onChange={(event) => setEditStartsAt(event.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-ad-ends">Ocultar após</Label>
                    <Input
                      id="edit-ad-ends"
                      type="date"
                      value={editEndsAt}
                      onChange={(event) => setEditEndsAt(event.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                </div>

                <DialogFooter className="mt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingAd(null)}
                    disabled={saving}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving && (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    )}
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
