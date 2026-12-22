"use client";

import type { EventStatus } from "@missao-servos/contracts";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { FocalPointPicker } from "@/components/media/FocalPointPicker";
import {
  MediaPicker,
  type MediaPickerSelection,
} from "@/components/media/MediaPicker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes";
import type {
  AdminEventMediaSummary,
  AdminEventView,
} from "@/modules/events/service";
import {
  EVENT_STATUS_LABELS,
  extractApiErrorMessage,
  slugifyEventTitle,
  toDateInputValue,
} from "./slug";

interface EventFormProps {
  mode: "create" | "edit";
  eventId?: string;
}

interface FormValues {
  title: string;
  slug: string;
  categoryLabel: string;
  summary: string;
  description: string;
  schedule: string;
  importantInfo: string;
  coverMedia: AdminEventMediaSummary | null;
  coverObjectPosition: string;
  startsAt: string;
  endsAt: string;
  venueName: string;
  address: string;
  city: string;
  state: string;
  mapsUrl: string;
  registrationUrl: string;
  registrationStartsAt: string;
  registrationEndsAt: string;
  displayStartsAt: string;
  displayEndsAt: string;
  status: EventStatus;
  isFeatured: boolean;
  sortOrder: string;
}

const EMPTY_FORM: FormValues = {
  title: "",
  slug: "",
  categoryLabel: "",
  summary: "",
  description: "",
  schedule: "",
  importantInfo: "",
  coverMedia: null,
  coverObjectPosition: "50% 50%",
  startsAt: "",
  endsAt: "",
  venueName: "",
  address: "",
  city: "",
  state: "",
  mapsUrl: "",
  registrationUrl: "",
  registrationStartsAt: "",
  registrationEndsAt: "",
  displayStartsAt: "",
  displayEndsAt: "",
  status: "draft",
  isFeatured: false,
  sortOrder: "0",
};

function eventToFormValues(event: AdminEventView): FormValues {
  return {
    title: event.title,
    slug: event.slug,
    categoryLabel: event.categoryLabel ?? "",
    summary: event.summary,
    description: event.description,
    schedule: event.schedule,
    importantInfo: event.importantInfo,
    coverMedia: event.coverMedia,
    coverObjectPosition: event.coverObjectPosition || "50% 50%",
    startsAt: toDateInputValue(event.startsAt),
    endsAt: toDateInputValue(event.endsAt),
    venueName: event.venueName,
    address: event.address,
    city: event.city,
    state: event.state,
    mapsUrl: event.mapsUrl ?? "",
    registrationUrl: event.registrationUrl ?? "",
    registrationStartsAt: toDateInputValue(event.registrationStartsAt),
    registrationEndsAt: toDateInputValue(event.registrationEndsAt),
    displayStartsAt: toDateInputValue(event.displayStartsAt),
    displayEndsAt: toDateInputValue(event.displayEndsAt),
    status: event.status,
    isFeatured: event.isFeatured,
    sortOrder: String(event.sortOrder),
  };
}

const SELECT_CLASSES =
  "h-10 w-full rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3 text-sm text-foreground backdrop-blur-md outline-none transition-colors focus-visible:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25";

function TextareaField({
  id,
  value,
  onChange,
  maxLength,
  rows = 4,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  maxLength: number;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <textarea
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      maxLength={maxLength}
      rows={rows}
      placeholder={placeholder}
      className="w-full rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-[#9da3b4] backdrop-blur-md outline-none transition-colors focus-visible:border-[#ffd500] focus-visible:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25"
    />
  );
}

export function EventForm({ mode, eventId }: EventFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [loading, setLoading] = useState(mode === "edit");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [dirty, setDirty] = useState(false);
  useUnsavedChangesGuard(dirty);

  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (mode !== "edit" || !eventId) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("criado") === "1") {
      setSuccessMessage("Evento criado.");
      router.replace(`/eventos/${eventId}`);
    }
  }, [eventId, mode, router]);

  const loadEvent = useCallback(async () => {
    if (mode !== "edit" || !eventId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(`/api/v1/admin/events/${eventId}`, {
        cache: "no-store",
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível carregar o evento."),
        );
      }
      const event = (data as { event: AdminEventView }).event;
      setValues(eventToFormValues(event));
      setSlugTouched(true);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o evento.",
      );
    } finally {
      setLoading(false);
    }
  }, [eventId, mode]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  function updateField<K extends keyof FormValues>(
    field: K,
    next: FormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [field]: next }));
    setDirty(true);
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function handleTitleChange(nextTitle: string) {
    setValues((prev) => ({
      ...prev,
      title: nextTitle,
      slug:
        mode === "create" && !slugTouched
          ? slugifyEventTitle(nextTitle)
          : prev.slug,
    }));
    setDirty(true);
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function handleMediaSelect(selection: MediaPickerSelection) {
    setValues((prev) => ({
      ...prev,
      coverMedia: {
        id: selection.asset.id,
        publicUrl: selection.asset.publicUrl,
        width: selection.asset.width,
        height: selection.asset.height,
        altDefault: selection.asset.altDefault,
      },
      coverObjectPosition: selection.objectPosition,
    }));
    setDirty(true);
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function validateLocally() {
    if (values.title.trim() && values.title.trim().length < 3) {
      return { field: "event-title", message: "Informe um título com pelo menos 3 caracteres." };
    }
    const cleanSlug = values.slug.trim();
    if ((cleanSlug || mode === "edit") && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      return { field: "event-slug", message: "Use apenas letras minúsculas, números e hífens no slug." };
    }
    if (values.startsAt && values.endsAt && values.endsAt < values.startsAt) {
      return { field: "event-ends-at", message: "A data de término não pode ser anterior ao início." };
    }
    if (
      values.displayStartsAt &&
      values.displayEndsAt &&
      values.displayEndsAt < values.displayStartsAt
    ) {
      return { field: "event-display-end", message: "O fim da exibição não pode ser anterior ao início." };
    }
    if (
      values.registrationStartsAt &&
      values.registrationEndsAt &&
      values.registrationEndsAt < values.registrationStartsAt
    ) {
      return { field: "event-reg-end", message: "O encerramento das inscrições não pode ser anterior à abertura." };
    }
    return null;
  }

  const issue = validateLocally();
  const invalidField = issue && issue.message === errorMessage ? issue.field : null;

  function buildPayload(statusOverride?: EventStatus) {
    const parsedOrder = Number.parseInt(values.sortOrder, 10);
    return {
      title: values.title.trim(),
      slug: values.slug.trim() || "evento-" + idempotencyKeyRef.current,
      categoryLabel: values.categoryLabel.trim() || null,
      summary: values.summary,
      description: values.description,
      schedule: values.schedule,
      importantInfo: values.importantInfo,
      coverMediaId: values.coverMedia?.id ?? null,
      coverObjectPosition: values.coverObjectPosition || "50% 50%",
      startsAt: values.startsAt || null,
      endsAt: values.endsAt || null,
      venueName: values.venueName,
      address: values.address,
      city: values.city,
      state: values.state,
      mapsUrl: values.mapsUrl.trim() || null,
      registrationUrl: values.registrationUrl.trim() || null,
      registrationStartsAt: values.registrationStartsAt || null,
      registrationEndsAt: values.registrationEndsAt || null,
      displayStartsAt: values.displayStartsAt || null,
      displayEndsAt: values.displayEndsAt || null,
      status: statusOverride ?? values.status,
      isFeatured: values.isFeatured,
      sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : 0,
    };
  }

  async function submitEvent(statusOverride?: EventStatus) {
    const localError = validateLocally();
    if (localError) {
      setErrorMessage(localError.message);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const isCreate = mode === "create";
      if (isCreate && !idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }

      const payload = buildPayload(statusOverride);
      const response = await fetch(
        isCreate ? "/api/v1/admin/events" : `/api/v1/admin/events/${eventId}`,
        {
          method: isCreate ? "POST" : "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(isCreate && idempotencyKeyRef.current
              ? { "Idempotency-Key": idempotencyKeyRef.current }
              : {}),
          },
          body: JSON.stringify(payload),
        },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível salvar o evento."),
        );
      }

      const saved = (data as { event: AdminEventView }).event;
      idempotencyKeyRef.current = null;

      if (isCreate) {
        setDirty(false);
        window.dispatchEvent(new CustomEvent("cms:pending-changed"));
        router.push(`/eventos/${saved.id}?criado=1`);
        return;
      }

      setValues(eventToFormValues(saved));
      setDirty(false);
      setSuccessMessage("Evento salvo com sucesso.");
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o evento.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitEvent();
  }

  async function handleDelete() {
    if (!eventId) return;
    setDeleting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/v1/admin/events/${eventId}`, {
        method: "DELETE",
      });
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          extractApiErrorMessage(data, "Não foi possível excluir o evento."),
        );
      }
      router.push("/eventos");
      window.dispatchEvent(new CustomEvent("cms:pending-changed"));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o evento.",
      );
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8">
        <Skeleton className="mb-3 h-5 w-24" />
        <Skeleton className="mb-6 h-9 w-56" />
        <div className="space-y-5">
          {[1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-52 w-full rounded-[18px]" />
          ))}
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8">
        <Link
          href="/eventos"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#9e9ea9] hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Eventos
        </Link>
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Erro ao abrir evento</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadEvent()}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8">
      <header className="mb-6">
        <Link
          href="/eventos"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#9e9ea9] hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Eventos
        </Link>
        <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f4f4f6]">
          {mode === "create" ? "Novo evento" : "Editar evento"}
        </h1>
      </header>

      {successMessage && (
        <Alert floating key={successMessage} variant="success" className="mb-5">
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>Salvo</AlertTitle>
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert floating key={errorMessage} variant="destructive" className="mb-5">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Verifique os campos</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Identidade</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-title">Nome do evento (opcional)</Label>
                  <span className="text-xs text-[#8d8d98] tabular-nums">
                    {values.title.length}/160
                  </span>
                </div>
                <Input
                  id="event-title" aria-invalid={invalidField === "event-title"} aria-describedby={invalidField === "event-title" ? "event-error" : "event-title-help"}
                  value={values.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  maxLength={160}
                  placeholder="Ex.: Retiro Jovem 2027"
                />
                <p id="event-title-help" className="text-sm">Use pelo menos 3 caracteres ou deixe o nome vazio.</p>
                {invalidField === "event-title" && <p id="event-error" className="field-error">{errorMessage}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="event-slug">Slug {mode === "edit" ? "*" : "(automático se vazio)"}</Label>
                <Input
                  id="event-slug" aria-invalid={invalidField === "event-slug"} aria-describedby={invalidField === "event-slug" ? "event-error" : undefined}
                  value={values.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updateField("slug", event.target.value.toLowerCase());
                  }}
                  maxLength={80}
                  required={mode === "edit"}
                  placeholder="retiro-jovem-2027"
                  className="font-mono text-xs"
                />
                {invalidField === "event-slug" && <p id="event-error" className="field-error">{errorMessage}</p>}
                <p className="font-mono text-[0.7rem] text-[#8d8d98]">
                  /eventos/{values.slug || "slug"}.html
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event-category">Categoria</Label>
                <Input
                  id="event-category"
                  value={values.categoryLabel}
                  onChange={(event) =>
                    updateField("categoryLabel", event.target.value)
                  }
                  maxLength={60}
                  placeholder="Retiro, Acampamento..."
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Capa (16:9)</Label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPickerOpen(true)}
                  >
                    <ImagePlus className="size-3.5" aria-hidden="true" />
                    {values.coverMedia ? "Trocar capa" : "Escolher capa"}
                  </Button>
                  {values.coverMedia && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateField("coverMedia", null)}
                    >
                      Remover
                    </Button>
                  )}
                </div>
              </div>

              {values.coverMedia ? (
                <FocalPointPicker
                  src={values.coverMedia.publicUrl}
                  alt={values.title || "Capa do evento"}
                  value={values.coverObjectPosition}
                  onChange={(next) => updateField("coverObjectPosition", next)}
                  aspect="16:9"
                />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center rounded-[12px] border border-dashed border-white/15 bg-[#101014] p-6 text-center">
                  <p className="text-sm text-[#9e9ea9]">Sem imagem de capa</p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="event-summary">Resumo</Label>
                <span className="text-xs text-[#8d8d98] tabular-nums">
                  {values.summary.length}/400
                </span>
              </div>
              <TextareaField
                id="event-summary"
                value={values.summary}
                onChange={(next) => updateField("summary", next)}
                maxLength={400}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="event-description">Descrição</Label>
                <span className="text-xs text-[#8d8d98] tabular-nums">
                  {values.description.length}/5000
                </span>
              </div>
              <TextareaField
                id="event-description"
                value={values.description}
                onChange={(next) => updateField("description", next)}
                maxLength={5000}
                rows={4}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-schedule">Programação</Label>
                  <span className="text-xs text-[#8d8d98] tabular-nums">
                    {values.schedule.length}/4000
                  </span>
                </div>
                <TextareaField
                  id="event-schedule"
                  value={values.schedule}
                  onChange={(next) => updateField("schedule", next)}
                  maxLength={4000}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-important">Avisos</Label>
                  <span className="text-xs text-[#8d8d98] tabular-nums">
                    {values.importantInfo.length}/2000
                  </span>
                </div>
                <TextareaField
                  id="event-important"
                  value={values.importantInfo}
                  onChange={(next) => updateField("importantInfo", next)}
                  maxLength={2000}
                  rows={3}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Data e local</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-starts-at">Início</Label>
              <Input
                id="event-starts-at"
                type="date"
                value={values.startsAt}
                onChange={(event) => updateField("startsAt", event.target.value)}
                className="tabular-nums"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-ends-at">Término</Label>
              <Input
                id="event-ends-at" aria-invalid={invalidField === "event-ends-at"} aria-describedby={invalidField === "event-ends-at" ? "event-error" : undefined}
                type="date"
                value={values.endsAt}
                onChange={(event) => updateField("endsAt", event.target.value)}
                className="tabular-nums"
              />
              {invalidField === "event-ends-at" && <p id="event-error" className="field-error">{errorMessage}</p>}
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-venue">Local</Label>
              <Input
                id="event-venue"
                value={values.venueName}
                onChange={(event) =>
                  updateField("venueName", event.target.value)
                }
                maxLength={160}
                placeholder="Chácara São José"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-address">Endereço</Label>
              <Input
                id="event-address"
                value={values.address}
                onChange={(event) => updateField("address", event.target.value)}
                maxLength={300}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-city">Cidade</Label>
              <Input
                id="event-city"
                value={values.city}
                onChange={(event) => updateField("city", event.target.value)}
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-state">UF</Label>
              <Input
                id="event-state"
                value={values.state}
                onChange={(event) =>
                  updateField("state", event.target.value.toUpperCase())
                }
                maxLength={10}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-maps">Google Maps</Label>
              <Input
                id="event-maps"
                type="url"
                value={values.mapsUrl}
                onChange={(event) => updateField("mapsUrl", event.target.value)}
                placeholder="https://maps.app.goo.gl/..."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Inscrições e exibição</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-registration-url">Link de inscrição</Label>
              <Input
                id="event-registration-url"
                type="text"
                value={values.registrationUrl}
                onChange={(event) =>
                  updateField("registrationUrl", event.target.value)
                }
                placeholder="https://... ou /inscricao.html"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-reg-start">Abertura das inscrições</Label>
              <Input
                id="event-reg-start"
                type="date"
                value={values.registrationStartsAt}
                onChange={(event) =>
                  updateField("registrationStartsAt", event.target.value)
                }
                className="tabular-nums"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-reg-end">
                Encerramento das inscrições
              </Label>
              <Input
                id="event-reg-end" aria-invalid={invalidField === "event-reg-end"} aria-describedby={invalidField === "event-reg-end" ? "event-error" : undefined}
                type="date"
                value={values.registrationEndsAt}
                onChange={(event) =>
                  updateField("registrationEndsAt", event.target.value)
                }
                className="tabular-nums"
              />
              {invalidField === "event-reg-end" && <p id="event-error" className="field-error">{errorMessage}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-display-start">
                Mostrar a partir de
              </Label>
              <Input
                id="event-display-start"
                type="date"
                value={values.displayStartsAt}
                onChange={(event) =>
                  updateField("displayStartsAt", event.target.value)
                }
                className="tabular-nums"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-display-end">Ocultar após</Label>
              <Input
                id="event-display-end" aria-invalid={invalidField === "event-display-end"} aria-describedby={invalidField === "event-display-end" ? "event-error" : undefined}
                type="date"
                value={values.displayEndsAt}
                onChange={(event) =>
                  updateField("displayEndsAt", event.target.value)
                }
                className="tabular-nums"
              />
              {invalidField === "event-display-end" && <p id="event-error" className="field-error">{errorMessage}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Publicação</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="event-status">Status</Label>
                <select
                  id="event-status"
                  value={values.status}
                  onChange={(event) =>
                    updateField("status", event.target.value as EventStatus)
                  }
                  className={SELECT_CLASSES}
                >
                  {(["draft", "published", "archived"] as EventStatus[]).map(
                    (status) => (
                      <option key={status} value={status}>
                        {EVENT_STATUS_LABELS[status]}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-sort-order">Ordem</Label>
                <Input
                  id="event-sort-order"
                  type="number"
                  min={-10000}
                  max={10000}
                  value={values.sortOrder}
                  onChange={(event) =>
                    updateField("sortOrder", event.target.value)
                  }
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[12px] border border-white/[0.07] bg-[#101014] px-4 py-3.5">
              <Label htmlFor="event-featured" className="text-sm font-medium">
                Destaque na agenda
              </Label>
              <Switch
                id="event-featured"
                checked={values.isFeatured}
                onCheckedChange={(checked) => updateField("isFeatured", checked)}
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                  {mode === "create" ? "Criar evento" : "Salvar alterações"}
                </Button>

                {mode === "edit" && values.status !== "archived" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => void submitEvent("archived")}
                  >
                    <Archive className="size-4" aria-hidden="true" />
                    Arquivar
                  </Button>
                )}
              </div>

              {mode === "edit" && (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={saving || deleting}
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Excluir evento
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </form>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={handleMediaSelect}
        defaultFolder="eventos"
        allowedKind="image"
        aspect="16:9"
        initialObjectPosition={values.coverObjectPosition}
        title="Escolher capa do evento"
      />

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir {values.title}</DialogTitle>
            <DialogDescription>
              O evento deixará de aparecer na agenda do site.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleting}
            >
              Confirmar exclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
