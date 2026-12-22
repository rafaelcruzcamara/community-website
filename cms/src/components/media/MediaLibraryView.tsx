"use client";

import {
  MEDIA_FOLDERS,
  type MediaAsset,
  type MediaFolder,
  type MediaKind,
} from "@missao-servos/contracts";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Film,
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
import { cn } from "@/lib/utils";
import { safeJson } from "@/lib/formatters";
import {
  MEDIA_FOLDER_LABELS,
  formatFileSize,
} from "./focal-point";
import { uploadMediaFile } from "./upload-client";

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; items: MediaAsset[]; nextCursor: string | null };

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
              "Não foi possível carregar os arquivos da biblioteca.",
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
          message: "Erro de conexão ao consultar a biblioteca de mídia.",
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
      const params = new URLSearchParams({ limit: "36", cursor: state.nextCursor });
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
        message: `Arquivo enviado e validado em "${MEDIA_FOLDER_LABELS[asset.folder]}".`,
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
        message: "Informações da mídia atualizadas.",
      });
      await loadMedia();
    } catch {
      setDeleteError("Erro de conexão ao salvar as alterações.");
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
            ? `${payload.error?.message ?? "Mídia em uso."} Uso atual: ${usageList}.`
            : (payload.error?.message ?? "Não foi possível excluir a mídia."),
        );
        setConfirmDeleteOpen(false);
        return;
      }

      setConfirmDeleteOpen(false);
      setActiveAsset(null);
      setFeedback({
        type: "success",
        message: "Mídia removida da biblioteca.",
      });
      await loadMedia();
    } catch {
      setDeleteError("Erro de conexão ao excluir a mídia.");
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
        message: "Link da mídia copiado.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível copiar o link automaticamente.",
      });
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
            Biblioteca de mídia
          </h1>
          <p className="mt-1.5 max-w-[62ch] text-[0.94rem] leading-[1.6] text-[var(--text-soft)]">
            Envie fotos e vídeos MP4, ajuste a descrição de acessibilidade e
            teste o ponto focal antes de usar nas páginas.
          </p>
        </div>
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
            {feedback.type === "success" ? "Pronto" : "Atenção"}
          </AlertTitle>
          <AlertDescription className="text-[var(--text-soft)]">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {state.status === "unauthenticated" ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <Alert>
              <AlertCircle />
              <AlertTitle>Sessão necessária</AlertTitle>
              <AlertDescription>
                Faça login para acessar e enviar arquivos para a biblioteca.
              </AlertDescription>
            </Alert>
            <Button asChild className="min-h-[44px] font-semibold">
              <Link href="/login">Ir para o login</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Enviar novo arquivo</CardTitle>
              <CardDescription>
                Imagens JPEG, PNG, WebP ou AVIF até 10 MB; vídeos MP4 até 25 MB.
                Arquivos SVG não são aceitos por segurança.
              </CardDescription>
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
                    className="min-h-[44px] rounded-[5px] border border-input bg-[var(--white)] px-3 py-2 text-sm"
                  >
                    {MEDIA_FOLDERS.map((folder) => (
                      <option key={folder} value={folder}>
                        {MEDIA_FOLDER_LABELS[folder]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="media-upload-alt">
                    Texto alternativo padrão (alt)
                  </Label>
                  <Input
                    id="media-upload-alt"
                    placeholder="Descreva brevemente o que aparece na imagem"
                    maxLength={220}
                    value={uploadAlt}
                    onChange={(event) => setUploadAlt(event.target.value)}
                    disabled={uploading}
                    className="min-h-[44px] bg-[var(--white)]"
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
                  "flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[5px] border-2 border-dashed p-6 text-center transition-colors",
                  dragActive
                    ? "border-[var(--accent-on-light)] bg-[var(--surface-warm)]"
                    : "border-[var(--border-strong)] bg-[var(--white)] hover:bg-[var(--surface-subtle)]",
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
                    <Loader2 className="size-6 animate-spin text-[var(--accent-on-light)]" />
                    <span className="text-sm font-semibold tabular-nums text-[var(--black)]">
                      Enviando... {progress}%
                    </span>
                    <div className="mt-1 h-2 w-full max-w-sm overflow-hidden rounded-[5px] bg-[var(--surface-subtle)]">
                      <div
                        className="h-full bg-[var(--yellow)] transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <Upload className="size-6 text-[var(--accent-on-light)]" />
                    <span className="text-sm font-semibold text-[var(--black)]">
                      Arraste um arquivo aqui ou clique para selecionar
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      O arquivo é verificado automaticamente antes de ficar disponível.
                    </span>
                  </>
                )}
              </label>
            </CardContent>
          </Card>

          <section className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="media-filter-folder" className="text-xs">
                    Pasta
                  </Label>
                  <select
                    id="media-filter-folder"
                    value={folderFilter}
                    onChange={(event) =>
                      setFolderFilter(event.target.value as MediaFolder | "all")
                    }
                    className="min-h-[40px] rounded-[5px] border border-input bg-[var(--white)] px-3 py-1.5 text-sm"
                  >
                    <option value="all">Todas</option>
                    {MEDIA_FOLDERS.map((folder) => (
                      <option key={folder} value={folder}>
                        {MEDIA_FOLDER_LABELS[folder]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Label htmlFor="media-filter-kind" className="text-xs">
                    Tipo
                  </Label>
                  <select
                    id="media-filter-kind"
                    value={kindFilter}
                    onChange={(event) =>
                      setKindFilter(event.target.value as MediaKind | "all")
                    }
                    className="min-h-[40px] rounded-[5px] border border-input bg-[var(--white)] px-3 py-1.5 text-sm"
                  >
                    <option value="all">Todos</option>
                    <option value="image">Imagens</option>
                    <option value="video">Vídeos</option>
                  </select>
                </div>
              </div>

              {state.status === "ready" && (
                <p className="text-xs font-medium tabular-nums text-[var(--muted)]">
                  {state.items.length}{" "}
                  {state.items.length === 1 ? "arquivo" : "arquivos"} exibidos
                </p>
              )}
            </div>

            {state.status === "loading" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="aspect-[4/3] w-full" />
                <Skeleton className="aspect-[4/3] w-full" />
              </div>
            )}

            {state.status === "error" && (
              <Card>
                <CardContent className="flex flex-col items-start gap-4">
                  <Alert variant="destructive">
                    <AlertCircle />
                    <AlertTitle>Erro ao carregar biblioteca</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                  </Alert>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadMedia()}
                    className="min-h-[44px]"
                  >
                    <RefreshCw className="size-4" />
                    Tentar novamente
                  </Button>
                </CardContent>
              </Card>
            )}

            {state.status === "ready" && state.items.length === 0 && (
              <Card>
                <CardContent className="flex flex-col items-start gap-3">
                  <p className="text-sm text-[var(--text-soft)]">
                    Nenhum arquivo encontrado com os filtros atuais.
                  </p>
                  {(folderFilter !== "all" || kindFilter !== "all") && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setFolderFilter("all");
                        setKindFilter("all");
                      }}
                      className="min-h-[40px]"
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
                    className="group flex flex-col overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] text-left transition-colors hover:border-[var(--accent-on-light)] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#141311]">
                      {asset.kind === "image" ? (
                        <img
                          src={asset.publicUrl}
                          alt={asset.altDefault || asset.storageKey}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--white)]">
                          <Film className="size-8" />
                          <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                            Vídeo MP4
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 p-3.5">
                      <span className="truncate text-sm font-semibold text-[var(--black)]">
                        {asset.altDefault || asset.storageKey}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                        <Badge variant="outline">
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
              <div className="mt-4 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  disabled={loadingMore}
                  onClick={() => void handleLoadMore()}
                  className="min-h-[44px]"
                >
                  {loadingMore ? "Carregando..." : "Carregar mais mídias"}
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
                  {formatFileSize(activeAsset.sizeBytes)} · {activeAsset.mimeType}
                </DialogDescription>
              </DialogHeader>

              {deleteError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Não foi possível concluir</AlertTitle>
                  <AlertDescription>{deleteError}</AlertDescription>
                </Alert>
              )}

              {activeAsset.kind === "image" ? (
                <div className="flex flex-col gap-2">
                  <div className="overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[var(--black)]">
                    <img
                      src={activeAsset.publicUrl}
                      alt={editAlt || activeAsset.storageKey}
                      className="aspect-video w-full object-contain"
                    />
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    O ponto focal é ajustado diretamente em cada seção de página
                    ou anúncio onde esta imagem for usada.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[#141311]">
                  <video
                    src={activeAsset.publicUrl}
                    controls
                    className="aspect-video w-full"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="detail-media-alt">
                    Texto alternativo (alt)
                  </Label>
                  <Input
                    id="detail-media-alt"
                    value={editAlt}
                    maxLength={220}
                    onChange={(event) => setEditAlt(event.target.value)}
                    disabled={savingEdit || deleting}
                    className="min-h-[44px] bg-[var(--white)]"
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
                    className="min-h-[44px] rounded-[5px] border border-input bg-[var(--white)] px-3 py-2 text-sm"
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
                <div className="flex flex-col gap-3 rounded-[5px] border border-[var(--danger)] bg-[var(--danger-bg)] p-4">
                  <p className="text-sm font-semibold text-[var(--danger)]">
                    Excluir este arquivo da biblioteca?
                  </p>
                  <p className="text-xs text-[var(--text-soft)]">
                    Se o arquivo estiver sendo usado em algum anúncio, evento ou
                    página, a exclusão será bloqueada automaticamente.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmDeleteOpen(false)}
                      disabled={deleting}
                      className="min-h-[40px]"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => void handleDelete()}
                      disabled={deleting}
                      className="min-h-[40px]"
                    >
                      {deleting && <Loader2 className="animate-spin" />}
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
                      className="min-h-[44px]"
                    >
                      <Copy className="size-4" />
                      Copiar link
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="min-h-[44px] text-[var(--danger)]"
                    >
                      <Trash2 className="size-4" />
                      Excluir
                    </Button>
                  </div>
                  <Button
                    type="button"
                    onClick={() => void handleSaveMetadata()}
                    disabled={savingEdit}
                    className="min-h-[44px] font-semibold"
                  >
                    {savingEdit && <Loader2 className="animate-spin" />}
                    Salvar alterações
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
