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
import { safeJson } from "@/lib/formatters";
import { cn } from "@/lib/utils";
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

const SELECT_CLASSES =
  "h-10 rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3 text-sm text-foreground backdrop-blur-md outline-none transition-colors focus-visible:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25";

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
              "Não foi possível carregar a biblioteca.",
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
              ? "Ajuste o ponto focal e confirme."
              : "Escolha da biblioteca ou envie um arquivo."}
          </DialogDescription>
        </DialogHeader>

        {selected ? (
          <div className="flex flex-col gap-4">
            {selected.kind === "image" ? (
              <FocalPointPicker
                src={selected.publicUrl}
                alt={selected.altDefault || "Prévia da imagem"}
                value={objectPosition}
                onChange={setObjectPosition}
                aspect={aspect}
              />
            ) : (
              <div className="overflow-hidden rounded-[12px] border border-white/[0.06] bg-[#0a0a0c]">
                <video
                  src={selected.publicUrl}
                  controls
                  className="aspect-video w-full"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8d8d98]">
              <span className="truncate font-medium text-[#f4f4f6]">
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
              >
                Trocar arquivo
              </Button>
              <Button type="button" onClick={handleConfirm}>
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
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="library">Biblioteca</TabsTrigger>
              <TabsTrigger value="upload">Enviar arquivo</TabsTrigger>
            </TabsList>

            <TabsContent value="library" className="flex flex-col gap-4">
              <select
                aria-label="Filtrar por pasta"
                value={folderFilter}
                onChange={(event) =>
                  setFolderFilter(event.target.value as MediaFolder | "all")
                }
                className={cn(SELECT_CLASSES, "w-fit")}
              >
                <option value="all">Todas as pastas</option>
                {MEDIA_FOLDERS.map((folder) => (
                  <option key={folder} value={folder}>
                    {MEDIA_FOLDER_LABELS[folder]}
                  </option>
                ))}
              </select>

              {listState.status === "loading" && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Skeleton className="aspect-[4/3] w-full rounded-[12px]" />
                  <Skeleton className="aspect-[4/3] w-full rounded-[12px]" />
                  <Skeleton className="aspect-[4/3] w-full rounded-[12px]" />
                </div>
              )}

              {listState.status === "error" && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Erro ao listar arquivos</AlertTitle>
                  <AlertDescription className="gap-3">
                    <span>{listState.message}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void fetchLibrary()}
                    >
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                      Tentar novamente
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {listState.status === "ready" && listState.items.length === 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-white/[0.07] bg-[#101014] p-5">
                  <p className="text-sm text-[#9e9ea9]">
                    Nenhuma mídia encontrada.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setTab("upload")}
                  >
                    Enviar arquivo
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
                        className="group flex flex-col overflow-hidden rounded-[12px] border border-white/[0.07] bg-[#101014] text-left transition-colors hover:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0a0a0c]">
                          {asset.kind === "image" ? (
                            <img
                              src={asset.publicUrl}
                              alt={asset.altDefault || asset.storageKey}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#c9c9d2]">
                              <Film className="size-6" aria-hidden="true" />
                              <span className="text-xs font-medium">MP4</span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-1 p-2.5">
                          <span className="truncate text-xs font-medium text-[#f4f4f6]">
                            {asset.altDefault || asset.storageKey}
                          </span>
                          <div className="flex items-center justify-between gap-2 text-[0.68rem] text-[#8d8d98]">
                            <Badge variant="secondary" className="px-1.5 py-0">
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
                        size="sm"
                        disabled={loadingMore}
                        onClick={() => void handleLoadMore()}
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
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Falha no envio</AlertTitle>
                  <AlertDescription>{uploadError}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="picker-upload-folder">Pasta</Label>
                  <select
                    id="picker-upload-folder"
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
                  <Label htmlFor="picker-upload-alt">Descrição (alt)</Label>
                  <Input
                    id="picker-upload-alt"
                    placeholder="Opcional"
                    value={uploadAlt}
                    maxLength={220}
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
                  "flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed p-6 text-center transition-colors",
                  dragActive
                    ? "border-[#ffd500] bg-[#ffd500]/[0.06]"
                    : "border-white/15 bg-[#101014] hover:border-white/25",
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
                    <Loader2
                      className="size-6 animate-spin text-[#ffd500]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium tabular-nums">
                      Enviando... {progress}%
                    </span>
                    <div className="mt-1 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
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
                      Arraste ou clique para escolher
                    </span>
                    <span className="text-xs text-[#8d8d98]">
                      JPG, PNG, WebP, AVIF (10 MB) · MP4 (25 MB)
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
