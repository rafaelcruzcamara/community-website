"use client";

import {
  MEDIA_FOLDERS,
  type MediaAsset,
  type MediaFolder,
  type MediaKind,
} from "@missao-servos/contracts";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Film,
  Images,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type DragEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { GlassIcon } from "@/components/ui/glass-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { safeJson } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { MEDIA_FOLDER_LABELS, formatFileSize } from "./focal-point";
import { uploadMediaFile } from "./upload-client";

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; items: MediaAsset[]; nextCursor: string | null };

const SELECT_CLASSES =
  "h-10 rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3 text-sm text-foreground backdrop-blur-md outline-none transition-colors focus-visible:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25";

export function MediaLibraryView() {
  const [folderFilter, setFolderFilter] = useState<MediaFolder | "all">("all");
  const [kindFilter, setKindFilter] = useState<MediaKind | "all">("all");
  const [state, setState] = useState<LoadState>({ status: "loading" });

  const [uploadFolder, setUploadFolder] = useState<MediaFolder>("home");
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [activeAsset, setActiveAsset] = useState<MediaAsset | null>(null);
  const [editAlt, setEditAlt] = useState("");
  const [editFolder, setEditFolder] = useState<MediaFolder>("home");
  const [loadingMore, setLoadingMore] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadMedia = useCallback(
    async (signal?: AbortSignal) => {
      setState({ status: "loading" });
      try {
        const params = new URLSearchParams({ limit: "36" });
        if (folderFilter !== "all") params.set("folder", folderFilter);
        if (kindFilter !== "all") params.set("kind", kindFilter);

        const res = await fetch(`/api/v1/admin/media?${params.toString()}`, {
          signal,
          cache: "no-store",
        });

        if (res.status === 401) {
          setState({ status: "unauthenticated" });
          return;
        }

        const payload = await safeJson<{
          items?: MediaAsset[];
          nextCursor?: string | null;
          error?: { message?: string };
        }>(res);

        if (!res.ok || !payload?.items) {
          setState({
            status: "error",
            message:
              payload?.error?.message ??
              "Não foi possível carregar os arquivos.",
          });
          return;
        }

        setState({
          status: "ready",
          items: payload.items,
          nextCursor: payload.nextCursor ?? null,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({
          status: "error",
          message: "Erro de conexão ao consultar a biblioteca.",
        });
      }
    },
    [folderFilter, kindFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadMedia(controller.signal);
    return () => controller.abort();
  }, [loadMedia]);

  function openAsset(asset: MediaAsset) {
    setActiveAsset(asset);
    setEditAlt(asset.altDefault);
    setEditFolder(asset.folder);
    setDeleteError(null);
    setConfirmDeleteOpen(false);
  }

  async function handleLoadMore() {
    if (state.status !== "ready" || !state.nextCursor) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: "36",
        cursor: state.nextCursor,
      });
      if (folderFilter !== "all") params.set("folder", folderFilter);
      if (kindFilter !== "all") params.set("kind", kindFilter);

      const res = await fetch(`/api/v1/admin/media?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await safeJson<{
        items?: MediaAsset[];
        nextCursor?: string | null;
        error?: { message?: string };
      }>(res);
      if (!res.ok || !payload?.items) {
        setFeedback({
          type: "error",
          message:
            payload?.error?.message ??
            "Não foi possível carregar mais arquivos.",
        });
        return;
      }
      setState((prev) =>
        prev.status === "ready"
          ? {
              status: "ready",
              items: [...prev.items, ...payload.items!],
              nextCursor: payload.nextCursor ?? null,
            }
          : prev,
      );
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao carregar mais arquivos.",
      });
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleUpload(file: File | undefined) {
    if (!file) return;
    setFeedback(null);
    setUploading(true);
    setProgress(0);

    try {
      const asset = await uploadMediaFile({
        file,
        folder: uploadFolder,
        altDefault: uploadAlt,
        onProgress: setProgress,
      });
      setUploadAlt("");
      setFeedback({
        type: "success",
        message: `Enviado para "${MEDIA_FOLDER_LABELS[asset.folder]}".`,
      });
      await loadMedia();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível enviar o arquivo.",
      });
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files[0];
    void handleUpload(file);
  }

  async function handleSaveMetadata() {
    if (!activeAsset) return;
    setSavingEdit(true);
    setDeleteError(null);
    setFeedback(null);

    try {
      const res = await fetch(
        `/api/v1/admin/media/${encodeURIComponent(activeAsset.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            altDefault: editAlt.trim(),
            folder: editFolder,
          }),
        },
      );
      const payload = (await res.json()) as {
        media?: MediaAsset;
        error?: { message?: string };
      };

      if (!res.ok || !payload.media) {
        setDeleteError(
          payload.error?.message ?? "Não foi possível salvar as alterações.",
        );
        return;
      }

      setActiveAsset(payload.media);
      setFeedback({
        type: "success",
        message: "Mídia atualizada.",
      });
      await loadMedia();
    } catch {
      setDeleteError("Erro de conexão ao salvar.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    if (!activeAsset) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(
        `/api/v1/admin/media/${encodeURIComponent(activeAsset.id)}`,
        { method: "DELETE" },
      );

      if (!res.ok) {
        const payload = (await res.json()) as {
          error?: {
            message?: string;
            details?: Array<{ message: string }>;
          };
        };
        const usageList = payload.error?.details
          ?.map((detail) => detail.message)
          .join(", ");
        setDeleteError(
          usageList
            ? `${payload.error?.message ?? "Mídia em uso."} Uso: ${usageList}.`
            : (payload.error?.message ?? "Não foi possível excluir."),
        );
        setConfirmDeleteOpen(false);
        return;
      }

      setConfirmDeleteOpen(false);
      setActiveAsset(null);
      setFeedback({
        type: "success",
        message: "Mídia removida.",
      });
      await loadMedia();
    } catch {
      setDeleteError("Erro de conexão ao excluir.");
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({
        type: "success",
        message: "Link copiado.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível copiar o link.",
      });
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-7 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon icon={Images} tone="violet" size="md" />
          <h1 className="text-[1.85rem] font-bold tracking-[-0.03em] text-[#f5f6fa]">
            Mídia
          </h1>
        </div>
      </header>

      {feedback && (
        <Alert floating key={feedback.message} variant={feedback.type === "error" ? "destructive" : "success"}>
          {feedback.type === "success" ? (
            <CheckCircle2 aria-hidden="true" />
          ) : (
            <AlertCircle aria-hidden="true" />
          )}
          <AlertTitle>
            {feedback.type === "success" ? "Pronto" : "Atenção"}
          </AlertTitle>
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}

      {state.status === "unauthenticated" ? (
        <Card className="items-start p-6">
          <p className="text-sm text-[#9e9ea9]">Faça login para continuar.</p>
          <Button asChild>
            <Link href="/login">Ir para o login</Link>
          </Button>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Enviar arquivo</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="media-upload-folder">Pasta</Label>
                  <select
                    id="media-upload-folder"
                    value={uploadFolder}
                    onChange={(event) =>
                      setUploadFolder(event.target.value as MediaFolder)
                    }
                    disabled={uploading}
                    className={SELECT_CLASSES}
                  >
                    {MEDIA_FOLDERS.map((folder) => (
                      <option key={folder} value={folder}>
                        {MEDIA_FOLDER_LABELS[folder]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="media-upload-alt">Descrição (alt)</Label>
                  <Input
                    id="media-upload-alt"
                    placeholder="Opcional"
                    maxLength={220}
                    value={uploadAlt}
                    onChange={(event) => setUploadAlt(event.target.value)}
                    disabled={uploading}
                  />
                </div>
              </div>

              <label
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex min-h-[128px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed p-6 text-center transition-colors",
                  dragActive
                    ? "border-[#ffd500] bg-[#ffd500]/[0.06]"
                    : "border-white/15 bg-[#101014] hover:border-white/25",
                  uploading && "pointer-events-none opacity-75",
                )}
              >
                <input
                  data-testid="media-upload-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    void handleUpload(file);
                  }}
                />
                {uploading ? (
                  <>
                    <Loader2
                      className="size-6 animate-spin text-[#ffd500]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-[#f4f4f6] tabular-nums">
                      Enviando... {progress}%
                    </span>
                    <div className="mt-1 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-[#ffd500] transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <Upload
                      className="size-5 text-[#ffd500]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-[#f4f4f6]">
                      Arraste ou clique para enviar
                    </span>
                    <span className="text-xs text-[#8d8d98]">
                      JPG, PNG, WebP, AVIF (10 MB) · MP4 (25 MB)
                    </span>
                  </>
                )}
              </label>
            </CardContent>
          </Card>

          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filtrar por pasta"
                  value={folderFilter}
                  onChange={(event) =>
                    setFolderFilter(event.target.value as MediaFolder | "all")
                  }
                  className={SELECT_CLASSES}
                >
                  <option value="all">Todas as pastas</option>
                  {MEDIA_FOLDERS.map((folder) => (
                    <option key={folder} value={folder}>
                      {MEDIA_FOLDER_LABELS[folder]}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filtrar por tipo"
                  value={kindFilter}
                  onChange={(event) =>
                    setKindFilter(event.target.value as MediaKind | "all")
                  }
                  className={SELECT_CLASSES}
                >
                  <option value="all">Todos os tipos</option>
                  <option value="image">Imagens</option>
                  <option value="video">Vídeos</option>
                </select>
              </div>

              {state.status === "ready" && (
                <span className="text-xs font-medium text-[#8d8d98] tabular-nums">
                  {state.items.length}{" "}
                  {state.items.length === 1 ? "arquivo" : "arquivos"}
                </span>
              )}
            </div>

            {state.status === "loading" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="aspect-[4/3] w-full rounded-[16px]" />
                <Skeleton className="aspect-[4/3] w-full rounded-[16px]" />
                <Skeleton className="aspect-[4/3] w-full rounded-[16px]" />
              </div>
            )}

            {state.status === "error" && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Erro ao carregar biblioteca</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                  <span>{state.message}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void loadMedia()}
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    Tentar novamente
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {state.status === "ready" && state.items.length === 0 && (
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-10">
                  <p className="text-sm text-[#9e9ea9]">
                    Nenhum arquivo encontrado.
                  </p>
                  {(folderFilter !== "all" || kindFilter !== "all") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFolderFilter("all");
                        setKindFilter("all");
                      }}
                    >
                      Limpar filtros
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {state.status === "ready" && state.items.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {state.items.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    data-testid="media-card"
                    onClick={() => openAsset(asset)}
                    className="group flex flex-col overflow-hidden rounded-[16px] border border-white/[0.07] bg-card text-left transition-colors hover:border-white/20 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101014]">
                      {asset.kind === "image" ? (
                        <img
                          src={asset.publicUrl}
                          alt={asset.altDefault || asset.storageKey}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#c9c9d2]">
                          <Film className="size-8" aria-hidden="true" />
                          <span className="text-xs font-medium uppercase tracking-wider">
                            MP4
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 p-3.5">
                      <span className="truncate text-sm font-medium text-[#f4f4f6]">
                        {asset.altDefault || asset.storageKey}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8d8d98]">
                        <Badge variant="secondary">
                          {MEDIA_FOLDER_LABELS[asset.folder]}
                        </Badge>
                        <span className="tabular-nums">
                          {asset.width && asset.height
                            ? `${asset.width}×${asset.height} · `
                            : ""}
                          {formatFileSize(asset.sizeBytes)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {state.status === "ready" && state.nextCursor && (
              <div className="flex justify-center pt-2">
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
          </section>
        </>
      )}

      <Dialog
        open={activeAsset !== null}
        onOpenChange={(open) => {
          if (!open && !savingEdit && !deleting) {
            setActiveAsset(null);
            setConfirmDeleteOpen(false);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {activeAsset && (
            <>
              <DialogHeader>
                <DialogTitle>Detalhes da mídia</DialogTitle>
                <DialogDescription className="tabular-nums">
                  {activeAsset.width && activeAsset.height
                    ? `${activeAsset.width}×${activeAsset.height} px · `
                    : ""}
                  {formatFileSize(activeAsset.sizeBytes)} ·{" "}
                  {activeAsset.mimeType}
                </DialogDescription>
              </DialogHeader>

              {deleteError && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Erro</AlertTitle>
                  <AlertDescription>{deleteError}</AlertDescription>
                </Alert>
              )}

              {activeAsset.kind === "image" ? (
                <div className="overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0a0a0c]">
                  <img
                    src={activeAsset.publicUrl}
                    alt={editAlt || activeAsset.storageKey}
                    className="aspect-video w-full object-contain"
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0a0a0c]">
                  <video
                    src={activeAsset.publicUrl}
                    controls
                    className="aspect-video w-full"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="detail-media-alt">Descrição (alt)</Label>
                  <Input
                    id="detail-media-alt"
                    value={editAlt}
                    maxLength={220}
                    onChange={(event) => setEditAlt(event.target.value)}
                    disabled={savingEdit || deleting}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="detail-media-folder">Pasta</Label>
                  <select
                    id="detail-media-folder"
                    value={editFolder}
                    onChange={(event) =>
                      setEditFolder(event.target.value as MediaFolder)
                    }
                    disabled={savingEdit || deleting}
                    className={SELECT_CLASSES}
                  >
                    {MEDIA_FOLDERS.map((folder) => (
                      <option key={folder} value={folder}>
                        {MEDIA_FOLDER_LABELS[folder]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {confirmDeleteOpen ? (
                <div className="flex flex-col gap-3 rounded-[12px] border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-sm font-medium text-red-200">
                    Excluir este arquivo da biblioteca?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmDeleteOpen(false)}
                      disabled={deleting}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => void handleDelete()}
                      disabled={deleting}
                    >
                      {deleting && (
                        <Loader2 className="animate-spin" aria-hidden="true" />
                      )}
                      Confirmar exclusão
                    </Button>
                  </div>
                </div>
              ) : (
                <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleCopyUrl(activeAsset.publicUrl)}
                    >
                      <Copy className="size-4" aria-hidden="true" />
                      Copiar link
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setConfirmDeleteOpen(true)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Excluir
                    </Button>
                  </div>
                  <Button
                    type="button"
                    disabled={savingEdit}
                    onClick={() => void handleSaveMetadata()}
                  >
                    {savingEdit && (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    )}
                    Salvar
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
