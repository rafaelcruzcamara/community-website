"use client";

import {
  MEDIA_FOLDERS,
  type MediaAsset,
  type MediaFolder,
  type MediaKind,
} from "@missao-servos/contracts";
import {
  AlertCircle,
  Film,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useState, type DragEvent } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { safeJson } from "@/lib/formatters";
import {
  MEDIA_FOLDER_LABELS,
  formatFileSize,
  type MediaAspectPreset,
} from "./focal-point";
import { FocalPointPicker } from "./FocalPointPicker";
import { uploadMediaFile } from "./upload-client";

export interface MediaPickerSelection {
  asset: MediaAsset;
  objectPosition: string;
}

interface MediaPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (selection: MediaPickerSelection) => void;
  defaultFolder?: MediaFolder;
  allowedKind?: MediaKind;
  aspect?: MediaAspectPreset;
  initialObjectPosition?: string;
  title?: string;
}

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: MediaAsset[]; nextCursor: string | null };

export function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  defaultFolder = "home",
  allowedKind,
  aspect = "16:9",
  initialObjectPosition = "50% 50%",
  title = "Selecionar mídia",
}: MediaPickerProps) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [folderFilter, setFolderFilter] = useState<MediaFolder | "all">("all");
  const [listState, setListState] = useState<ListState>({ status: "loading" });

  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [objectPosition, setObjectPosition] = useState(initialObjectPosition);
  const [loadingMore, setLoadingMore] = useState(false);

  const [uploadFolder, setUploadFolder] = useState<MediaFolder>(defaultFolder);
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fetchLibrary = useCallback(
    async (signal?: AbortSignal) => {
      setListState({ status: "loading" });
      try {
        const params = new URLSearchParams({ limit: "36" });
        if (folderFilter !== "all") params.set("folder", folderFilter);
        if (allowedKind) params.set("kind", allowedKind);

        const res = await fetch(`/api/v1/admin/media?${params.toString()}`, {
          signal,
          cache: "no-store",
        });
        const payload = await safeJson<{
          items?: MediaAsset[];
          nextCursor?: string | null;
          error?: { message?: string };
        }>(res);

        if (!res.ok || !payload?.items) {
          setListState({
            status: "error",
            message:
              payload?.error?.message ??
              "Não foi possível carregar a biblioteca de mídia.",
          });
          return;
        }

        setListState({
          status: "ready",
          items: payload.items,
          nextCursor: payload.nextCursor ?? null,
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setListState({
          status: "error",
          message: "Erro de conexão ao consultar a biblioteca.",
        });
      }
    },
    [allowedKind, folderFilter],
  );

  useEffect(() => {
    if (!open) return;
    setSelected(null);
    setObjectPosition(initialObjectPosition);
    const controller = new AbortController();
    void fetchLibrary(controller.signal);
    return () => controller.abort();
  }, [fetchLibrary, initialObjectPosition, open]);

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    setProgress(0);

    try {
      const asset = await uploadMediaFile({
        file,
        folder: uploadFolder,
        altDefault: uploadAlt,
        onProgress: setProgress,
      });
      setSelected(asset);
      setObjectPosition("50% 50%");
      setUploadAlt("");
      await fetchLibrary();
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o arquivo.",
      );
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files[0];
    void handleFileUpload(file);
  }

  async function handleLoadMore() {
    if (listState.status !== "ready" || !listState.nextCursor) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: "36",
        cursor: listState.nextCursor,
      });
      if (folderFilter !== "all") params.set("folder", folderFilter);
      if (allowedKind) params.set("kind", allowedKind);

      const res = await fetch(`/api/v1/admin/media?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await safeJson<{
        items?: MediaAsset[];
        nextCursor?: string | null;
        error?: { message?: string };
      }>(res);
      if (res.ok && payload?.items) {
        setListState((prev) =>
          prev.status === "ready"
            ? {
                status: "ready",
                items: [...prev.items, ...payload.items!],
                nextCursor: payload.nextCursor ?? null,
              }
            : prev,
        );
      }
    } finally {
      setLoadingMore(false);
    }
  }

  function handleConfirm() {
    if (!selected) return;
    onSelect({ asset: selected, objectPosition });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {selected
              ? "Ajuste o ponto focal na proporção do espaço e confirme a seleção."
              : "Escolha um arquivo da biblioteca ou envie uma nova foto/vídeo."}
          </DialogDescription>
        </DialogHeader>

        {selected ? (
          <div className="flex flex-col gap-4">
            {selected.kind === "image" ? (
              <FocalPointPicker
                src={selected.publicUrl}
                alt={selected.altDefault || "Prévia da imagem selecionada"}
                value={objectPosition}
                onChange={setObjectPosition}
                aspect={aspect}
              />
            ) : (
              <div className="overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[#141311]">
                <video
                  src={selected.publicUrl}
                  controls
                  className="aspect-video w-full"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <span className="truncate font-medium text-[var(--black)]">
                {selected.altDefault || selected.storageKey}
              </span>
              <span className="tabular-nums">
                {selected.width && selected.height
                  ? `${selected.width}×${selected.height} px · `
                  : ""}
                {formatFileSize(selected.sizeBytes)}
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelected(null)}
                className="min-h-[44px]"
              >
                Trocar arquivo
              </Button>
              <Button
                type="button"
                onClick={handleConfirm}
                className="min-h-[44px] font-semibold"
              >
                Usar esta mídia
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(value) =>
              setTab(value === "upload" ? "upload" : "library")
            }
            className="gap-4"
          >
            <TabsList className="flex h-auto w-full flex-col sm:inline-flex sm:w-fit sm:flex-row">
              <TabsTrigger value="library" className="min-h-[40px] w-full px-4 sm:w-auto">
                Escolher da biblioteca
              </TabsTrigger>
              <TabsTrigger value="upload" className="min-h-[40px] w-full px-4 sm:w-auto">
                Enviar nova foto/vídeo
              </TabsTrigger>
            </TabsList>

            <TabsContent value="library" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="picker-folder-filter" className="text-xs">
                  Pasta
                </Label>
                <select
                  id="picker-folder-filter"
                  value={folderFilter}
                  onChange={(event) =>
                    setFolderFilter(event.target.value as MediaFolder | "all")
                  }
                  className="min-h-[40px] rounded-[5px] border border-input bg-[var(--white)] px-3 py-1.5 text-sm text-[var(--text)]"
                >
                  <option value="all">Todas as pastas</option>
                  {MEDIA_FOLDERS.map((folder) => (
                    <option key={folder} value={folder}>
                      {MEDIA_FOLDER_LABELS[folder]}
                    </option>
                  ))}
                </select>
              </div>

              {listState.status === "loading" && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="aspect-[4/3] w-full" />
                </div>
              )}

              {listState.status === "error" && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Erro ao listar arquivos</AlertTitle>
                  <AlertDescription className="gap-3">
                    <span>{listState.message}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void fetchLibrary()}
                    >
                      <RefreshCw className="size-3.5" />
                      Tentar novamente
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {listState.status === "ready" && listState.items.length === 0 && (
                <div className="flex flex-col items-start gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] p-6">
                  <p className="text-sm text-[var(--text-soft)]">
                    Nenhuma mídia encontrada neste filtro.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setTab("upload")}
                    className="min-h-[40px]"
                  >
                    Enviar primeiro arquivo
                  </Button>
                </div>
              )}

              {listState.status === "ready" && listState.items.length > 0 && (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {listState.items.map((asset) => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => {
                          setSelected(asset);
                          setObjectPosition("50% 50%");
                        }}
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
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--white)]">
                              <Film className="size-6" />
                              <span className="text-xs font-medium">MP4</span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-1 p-2.5">
                          <span className="truncate text-xs font-semibold text-[var(--black)]">
                            {asset.altDefault || asset.storageKey}
                          </span>
                          <div className="flex items-center justify-between gap-2 text-[0.7rem] text-[var(--muted)]">
                            <Badge variant="outline" className="px-1.5 py-0 text-[0.65rem]">
                              {MEDIA_FOLDER_LABELS[asset.folder]}
                            </Badge>
                            <span className="tabular-nums">
                              {asset.width && asset.height
                                ? `${asset.width}×${asset.height}`
                                : formatFileSize(asset.sizeBytes)}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                  {listState.nextCursor && (
                    <div className="flex justify-center pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={loadingMore}
                        onClick={() => void handleLoadMore()}
                        className="min-h-[44px]"
                      >
                        {loadingMore ? "Carregando..." : "Carregar mais"}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </TabsContent>

            <TabsContent value="upload" className="flex flex-col gap-4">
              {uploadError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Falha no envio</AlertTitle>
                  <AlertDescription>{uploadError}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="picker-upload-folder">Pasta de destino</Label>
                  <select
                    id="picker-upload-folder"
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
                  <Label htmlFor="picker-upload-alt">
                    Descrição da imagem (alt)
                  </Label>
                  <Input
                    id="picker-upload-alt"
                    placeholder="Ex.: Peregrinos no Caminho de São José"
                    value={uploadAlt}
                    maxLength={220}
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
                  "flex min-h-[168px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[5px] border-2 border-dashed p-6 text-center transition-colors",
                  dragActive
                    ? "border-[var(--accent-on-light)] bg-[var(--surface-warm)]"
                    : "border-[var(--border-strong)] bg-[var(--white)] hover:bg-[var(--surface-subtle)]",
                  uploading && "pointer-events-none opacity-75",
                )}
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    void handleFileUpload(file);
                  }}
                />
                {uploading ? (
                  <>
                    <Loader2 className="size-6 animate-spin text-[var(--accent-on-light)]" />
                    <span className="text-sm font-semibold tabular-nums text-[var(--black)]">
                      Enviando arquivo... {progress}%
                    </span>
                    <div className="mt-1 h-2 w-full max-w-xs overflow-hidden rounded-[5px] bg-[var(--surface-subtle)]">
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
                      Arraste o arquivo aqui ou clique para escolher
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      JPEG, PNG, WebP ou AVIF (até 10 MB) · Vídeo MP4 (até 25 MB)
                    </span>
                  </>
                )}
              </label>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
