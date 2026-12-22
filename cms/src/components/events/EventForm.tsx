"use client";

import type { EventStatus } from "@missao-servos/contracts";
import {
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
import type {
  AdminEventMediaSummary,
  AdminEventView,
} from "@/modules/events/service";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes";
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
      className="w-full rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] px-3 py-2.5 text-sm leading-relaxed text-[var(--black)] placeholder:text-[var(--text-soft)] focus-visible:border-[var(--accent-on-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-on-light)]/25"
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
      setSuccessMessage(
        "Evento criado com sucesso. Você pode continuar editando os detalhes abaixo.",
      );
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

  function validateLocally(): string | null {
    if (values.title.trim().length < 3) {
      return "Informe um título com pelo menos 3 caracteres.";
    }
    const cleanSlug = values.slug.trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      return "Use apenas letras minúsculas, números e hífens no endereço (slug).";
    }
    if (values.startsAt && values.endsAt && values.endsAt < values.startsAt) {
      return "A data de término do evento não pode ser anterior ao início.";
    }
    if (
      values.displayStartsAt &&
      values.displayEndsAt &&
      values.displayEndsAt < values.displayStartsAt
    ) {
      return "O fim da exibição no site não pode ser anterior ao início.";
    }
    if (
      values.registrationStartsAt &&
      values.registrationEndsAt &&
      values.registrationEndsAt < values.registrationStartsAt
    ) {
      return "O encerramento das inscrições não pode ser anterior à abertura.";
    }
    return null;
  }

  function buildPayload(statusOverride?: EventStatus) {
    const parsedOrder = Number.parseInt(values.sortOrder, 10);
    return {
      title: values.title.trim(),
      slug: values.slug.trim(),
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
      setErrorMessage(localError);
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const payload = buildPayload(statusOverride);
      const isCreate = mode === "create";
      if (isCreate && !idempotencyKeyRef.current) {
        idempotencyKeyRef.current = crypto.randomUUID();
      }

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
          extractApiErrorMessage(
            data,
            "Não foi possível salvar o evento. Revise os campos e tente novamente.",
          ),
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
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <Skeleton className="mb-4 h-6 w-40" />
        <Skeleton className="mb-8 h-10 w-72" />
        <div className="space-y-6">
          {[1, 2, 3, 4].map((index) => (
            <Card key={index}>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-72" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <Link
          href="/eventos"
          className="mb-6 inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-on-light)] hover:text-[var(--black)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para eventos
        </Link>
        <Alert variant="destructive">
          <AlertTitle>Não foi possível abrir o evento</AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{loadError}</span>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadEvent()}
              className="min-h-[44px]"
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-8">
        <Link
          href="/eventos"
          className="mb-3 inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-on-light)] hover:text-[var(--black)]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para eventos
        </Link>
        <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-[var(--black)]">
          {mode === "create" ? "Novo evento" : "Editar evento"}
        </h1>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--text-soft)]">
          Organize os dados em 4 etapas simples. Você pode salvar como rascunho
          e publicar quando tudo estiver revisado.
        </p>
      </div>

      {successMessage && (
        <Alert className="mb-6 border-[var(--border-light)] bg-[var(--white)]">
          <CheckCircle2
            className="size-4 text-[var(--accent-on-light)]"
            aria-hidden="true"
          />
          <AlertTitle>Tudo certo</AlertTitle>
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert variant="destructive" className="mb-6">
          <AlertTitle>Verifique os campos do evento</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
        {/* Bloco 1 — Identidade */}
        <Card>
          <CardHeader>
            <CardTitle>1. Identidade</CardTitle>
            <CardDescription>
              Título, endereço no site, imagem de capa (16:9) e textos
              principais.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-title">Título do evento *</Label>
                  <span className="text-xs text-[var(--text-soft)] tabular-nums">
                    {values.title.length} / 160
                  </span>
                </div>
                <Input
                  id="event-title"
                  value={values.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  maxLength={160}
                  required
                  placeholder="Ex.: Retiro Jovem 2027"
                  className="min-h-[44px]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event-slug">Endereço (slug) *</Label>
                <Input
                  id="event-slug"
                  value={values.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updateField("slug", event.target.value.toLowerCase());
                  }}
                  maxLength={80}
                  required
                  placeholder="retiro-jovem-2027"
                  className="min-h-[44px] font-mono text-sm"
                />
                <p className="text-xs text-[var(--text-soft)]">
                  Prévia: /eventos/{values.slug || "seu-evento"}.html
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event-category">Categoria (opcional)</Label>
                <Input
                  id="event-category"
                  value={values.categoryLabel}
                  onChange={(event) =>
                    updateField("categoryLabel", event.target.value)
                  }
                  maxLength={60}
                  placeholder="Ex.: Acampamento, Retiro, Formação"
                  className="min-h-[44px]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Imagem de capa (proporção 16:9)</Label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPickerOpen(true)}
                    className="min-h-[44px]"
                  >
                    <ImagePlus className="size-4" aria-hidden="true" />
                    {values.coverMedia ? "Trocar capa" : "Escolher capa"}
                  </Button>
                  {values.coverMedia && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => updateField("coverMedia", null)}
                      className="min-h-[44px]"
                    >
                      Remover capa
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
                <div className="flex aspect-video w-full flex-col items-center justify-center rounded-[5px] border border-dashed border-[var(--border-light)] bg-[#f4f2ec] p-6 text-center">
                  <p className="text-sm font-medium text-[var(--black)]">
                    Nenhuma capa selecionada
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-soft)]">
                    Recomendado: imagem horizontal 16:9 (ex.: 1280×720 px).
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="event-summary">Resumo curto</Label>
                <span className="text-xs text-[var(--text-soft)] tabular-nums">
                  {values.summary.length} / 400
                </span>
              </div>
              <TextareaField
                id="event-summary"
                value={values.summary}
                onChange={(next) => updateField("summary", next)}
                maxLength={400}
                rows={2}
                placeholder="Aparece no card da agenda e no topo da página do evento."
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="event-description">Descrição completa</Label>
                <span className="text-xs text-[var(--text-soft)] tabular-nums">
                  {values.description.length} / 5000
                </span>
              </div>
              <TextareaField
                id="event-description"
                value={values.description}
                onChange={(next) => updateField("description", next)}
                maxLength={5000}
                rows={4}
                placeholder="Conte o objetivo do encontro e para quem ele é destinado."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-schedule">Programação</Label>
                  <span className="text-xs text-[var(--text-soft)] tabular-nums">
                    {values.schedule.length} / 4000
                  </span>
                </div>
                <TextareaField
                  id="event-schedule"
                  value={values.schedule}
                  onChange={(next) => updateField("schedule", next)}
                  maxLength={4000}
                  rows={3}
                  placeholder="Horários, missas, pregações ou momentos principais."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="event-important">Avisos importantes</Label>
                  <span className="text-xs text-[var(--text-soft)] tabular-nums">
                    {values.importantInfo.length} / 2000
                  </span>
                </div>
                <TextareaField
                  id="event-important"
                  value={values.importantInfo}
                  onChange={(next) => updateField("importantInfo", next)}
                  maxLength={2000}
                  rows={3}
                  placeholder="O que levar, orientações de transporte ou alimentação."
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bloco 2 — Data e Local */}
        <Card>
          <CardHeader>
            <CardTitle>2. Data e Local</CardTitle>
            <CardDescription>
              Datas reais do encontro e informações de localização (fuso de
              Cuiabá).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-starts-at">Início do evento</Label>
              <Input
                id="event-starts-at"
                type="date"
                value={values.startsAt}
                onChange={(event) => updateField("startsAt", event.target.value)}
                className="min-h-[44px] tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="event-ends-at">Término do evento</Label>
              <Input
                id="event-ends-at"
                type="date"
                value={values.endsAt}
                onChange={(event) => updateField("endsAt", event.target.value)}
                className="min-h-[44px] tabular-nums"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-venue">Nome do local</Label>
              <Input
                id="event-venue"
                value={values.venueName}
                onChange={(event) => updateField("venueName", event.target.value)}
                maxLength={160}
                placeholder="Ex.: Chácara São José"
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-address">Endereço</Label>
              <Input
                id="event-address"
                value={values.address}
                onChange={(event) => updateField("address", event.target.value)}
                maxLength={300}
                placeholder="Estrada, bairro ou referência"
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="event-city">Cidade</Label>
              <Input
                id="event-city"
                value={values.city}
                onChange={(event) => updateField("city", event.target.value)}
                maxLength={100}
                placeholder="Nossa Senhora do Livramento"
                className="min-h-[44px]"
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
                placeholder="MT"
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="event-maps">Link do Google Maps (https://)</Label>
              <Input
                id="event-maps"
                type="url"
                value={values.mapsUrl}
                onChange={(event) => updateField("mapsUrl", event.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="min-h-[44px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* Bloco 3 — Inscrições e Exibição */}
        <Card>
          <CardHeader>
            <CardTitle>3. Inscrições e Exibição</CardTitle>
            <CardDescription>
              Configure o link externo de inscrição e o período em que o evento
              fica visível na agenda pública.
            </CardDescription>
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
                className="min-h-[44px]"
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
                className="min-h-[44px] tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="event-reg-end">
                Encerramento das inscrições
              </Label>
              <Input
                id="event-reg-end"
                type="date"
                value={values.registrationEndsAt}
                onChange={(event) =>
                  updateField("registrationEndsAt", event.target.value)
                }
                className="min-h-[44px] tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="event-display-start">
                Mostrar no site a partir de
              </Label>
              <Input
                id="event-display-start"
                type="date"
                value={values.displayStartsAt}
                onChange={(event) =>
                  updateField("displayStartsAt", event.target.value)
                }
                className="min-h-[44px] tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="event-display-end">Ocultar no site após</Label>
              <Input
                id="event-display-end"
                type="date"
                value={values.displayEndsAt}
                onChange={(event) =>
                  updateField("displayEndsAt", event.target.value)
                }
                className="min-h-[44px] tabular-nums"
              />
            </div>
          </CardContent>
        </Card>

        {/* Bloco 4 — Publicação */}
        <Card>
          <CardHeader>
            <CardTitle>4. Publicação</CardTitle>
            <CardDescription>
              Defina o status do evento na agenda e se ele recebe destaque.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="event-status">Status</Label>
                <select
                  id="event-status"
                  value={values.status}
                  onChange={(event) =>
                    updateField("status", event.target.value as EventStatus)
                  }
                  className="min-h-[44px] w-full rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] px-3 text-sm text-[var(--black)] focus-visible:border-[var(--accent-on-light)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-on-light)]/25"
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
                <Label htmlFor="event-sort-order">Ordem de exibição</Label>
                <Input
                  id="event-sort-order"
                  type="number"
                  min={-10000}
                  max={10000}
                  value={values.sortOrder}
                  onChange={(event) =>
                    updateField("sortOrder", event.target.value)
                  }
                  className="min-h-[44px] tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[5px] border border-[var(--border-light)] bg-[#fbfaf7] p-4">
              <div>
                <Label htmlFor="event-featured" className="text-sm font-semibold">
                  Evento em destaque
                </Label>
                <p className="text-xs text-[var(--text-soft)]">
                  Sinaliza este evento como prioridade na agenda pública.
                </p>
              </div>
              <Switch
                id="event-featured"
                checked={values.isFeatured}
                onCheckedChange={(checked) => updateField("isFeatured", checked)}
              />
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] bg-[var(--black)] text-[var(--white)] hover:bg-[#2a2a2a]"
                >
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
                    className="min-h-[44px]"
                  >
                    <Archive className="size-4" aria-hidden="true" />
                    Arquivar
                  </Button>
                )}
              </div>

              {mode === "edit" && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving || deleting}
                  onClick={() => setDeleteDialogOpen(true)}
                  className="min-h-[44px] text-red-700 hover:border-red-300 hover:bg-red-50 hover:text-red-800"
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
            <DialogTitle>Excluir evento</DialogTitle>
            <DialogDescription>
              Tem certeza de que deseja remover <strong>{values.title}</strong>?
              Ele deixará de aparecer na agenda do site.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
              className="min-h-[44px]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleting}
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
