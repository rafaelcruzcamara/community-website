"use client";

import { SafeHrefSchema } from "@missao-servos/contracts";
import type { MediaAsset, MediaKind, PageKey } from "@missao-servos/contracts";
import {
  ArrowDown,
  ArrowUp,
  Film,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { MEDIA_ASPECT_CLASSES } from "@/components/media/focal-point";
import { MediaPicker } from "@/components/media/MediaPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  MULTILINE_FIELDS,
  PAGE_CATALOG,
  createDefaultListItem,
  getFieldLabel,
  getFieldMaxLength,
  getMediaAspectForField,
  getObjectPositionFieldForImage,
  getScopedEnumOptions,
  isFixedListField,
  isPublicMediaRef,
} from "./block-catalog";

interface BlockFormFieldsProps {
  invalidPath: string;
  validationError: string | null;
  pageKey: PageKey;
  blockKey: string;
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

interface ActivePickerState {
  path: Array<string | number>;
  fieldKey: string;
  allowedKind: MediaKind;
  siblingObjectPosKey: string | null;
  currentObjectPosition: string;
}

function getAtPath(root: unknown, path: Array<string | number>): unknown {
  let cursor = root;
  for (const segment of path) {
    if (cursor === null || typeof cursor !== "object") return undefined;
    cursor = (cursor as Record<string | number, unknown>)[segment];
  }
  return cursor;
}

function setAtPath(
  root: Record<string, unknown>,
  path: Array<string | number>,
  nextValue: unknown,
): Record<string, unknown> {
  const clone = structuredClone(root);
  let cursor: Record<string | number, unknown> = clone;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (key === undefined) continue;
    const child = cursor[key];
    if (child && typeof child === "object") {
      cursor = child as Record<string | number, unknown>;
    } else {
      return root;
    }
  }
  const leafKey = path[path.length - 1];
  if (leafKey !== undefined) {
    if (nextValue === undefined) delete cursor[leafKey];
    else cursor[leafKey] = nextValue;
  }
  return clone;
}

function moveArrayItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return items;
  copy.splice(to, 0, moved);
  return copy;
}

const TEXTAREA_CLASSES =
  "w-full rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-[#9da3b4] backdrop-blur-md outline-none transition-colors focus-visible:border-[#ffd500] focus-visible:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25";

const SELECT_CLASSES =
  "h-10 rounded-[11px] border border-white/[0.13] bg-white/[0.045] px-3 text-sm text-foreground backdrop-blur-md outline-none transition-colors focus-visible:border-[#ffd500] focus-visible:ring-2 focus-visible:ring-[#ffd500]/25";

export function BlockFormFields({
  invalidPath,
  validationError,
  pageKey,
  blockKey,
  value,
  onChange,
}: BlockFormFieldsProps) {
  const [picker, setPicker] = useState<ActivePickerState | null>(null);
  const defaultFolder = PAGE_CATALOG[pageKey].defaultFolder;

  function updateField(path: Array<string | number>, nextValue: unknown) {
    onChange(setAtPath(value, path, nextValue));
  }

  function handleMediaSelected(selection: {
    asset: MediaAsset;
    objectPosition: string;
  }) {
    if (!picker) return;
    if (picker.allowedKind === "video") {
      onChange(setAtPath(value, picker.path, selection.asset.publicUrl));
      return;
    }

    let updated = setAtPath(value, picker.path, {
      src: selection.asset.publicUrl,
      ...(selection.asset.width ? { width: selection.asset.width } : {}),
      ...(selection.asset.height ? { height: selection.asset.height } : {}),
    });

    if (picker.siblingObjectPosKey) {
      const parentPath = picker.path.slice(0, -1);
      updated = setAtPath(
        updated,
        [...parentPath, picker.siblingObjectPosKey],
        selection.objectPosition,
      );
    }

    onChange(updated);
  }

  function destination(
    obj: Record<string, unknown>,
    parent: (string | number)[],
  ) {
    const path = [...parent, "href"];
    const id = "field-" + path.join("-");
    const href = typeof obj.href === "string" ? obj.href : "";
    const error = href && !SafeHrefSchema.safeParse(href.trim()).success;
    return (
      <div key={id} className="flex flex-col gap-2">
        <Label htmlFor={id}>Destino</Label>
        <Input
          id={id}
          data-testid={"field-" + path.join(".")}
          value={href}
          maxLength={500}
          placeholder="/eventos.html ou https://…"
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          onChange={({ target }) =>
            updateField(path, target.value.trim() || undefined)
          }
        />
        {error && (
          <p className="field-error" id={id + "-error"} role="alert">
            Use um caminho iniciado por / ou um endereço HTTPS válido.
          </p>
        )}
      </div>
    );
  }

  function renderNode(
    node: unknown,
    fieldKey: string,
    path: Array<string | number>,
    parentObject?: Record<string, unknown>,
  ) {
    const inputId = `field-${path.join("-")}`;
    const label = getFieldLabel(fieldKey);
    const error = invalidPath === path.join(".") ? validationError : null;
    const validation = error
      ? { "aria-invalid": true, "aria-describedby": inputId + "-error" }
      : {};

    if (
      typeof node === "string" &&
      fieldKey === "src" &&
      parentObject?.type === "video"
    ) {
      return (
        <div
          key={inputId}
          className="flex flex-col gap-3 rounded-[12px] border border-white/[0.07] bg-[#101014] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#f4f4f6]">
              Vídeo MP4
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid={`pick-video-${path.join(".")}`}
              onClick={() =>
                setPicker({
                  path,
                  fieldKey,
                  allowedKind: "video",
                  siblingObjectPosKey: null,
                  currentObjectPosition: "50% 50%",
                })
              }
            >
              <Film className="size-3.5" aria-hidden="true" />
              Trocar vídeo
            </Button>
          </div>
          {node && (
            <div className="max-w-sm overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#0a0a0c]">
              <video
                src={node}
                controls
                preload="metadata"
                className="aspect-video w-full"
              />
            </div>
          )}
        </div>
      );
    }

    if (isPublicMediaRef(node)) {
      const aspect = getMediaAspectForField(pageKey, blockKey, fieldKey);
      const siblingObjectPosKey = getObjectPositionFieldForImage(
        pageKey,
        blockKey,
        fieldKey,
      );
      const currentPos =
        siblingObjectPosKey &&
        typeof parentObject?.[siblingObjectPosKey] === "string"
          ? (parentObject[siblingObjectPosKey] as string)
          : "50% 50%";

      return (
        <div
          key={inputId}
          className="flex flex-col gap-3 rounded-[12px] border border-white/[0.07] bg-[#101014] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#f4f4f6]">{label}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid={`pick-media-${path.join(".")}`}
              onClick={() =>
                setPicker({
                  path,
                  fieldKey,
                  allowedKind: "image",
                  siblingObjectPosKey,
                  currentObjectPosition: currentPos,
                })
              }
            >
              <ImagePlus className="size-3.5" aria-hidden="true" />
              Trocar foto
            </Button>
          </div>
          <div
            className={cn(
              "max-w-sm overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#0a0a0c]",
              MEDIA_ASPECT_CLASSES[aspect],
            )}
          >
            <img
              src={node.src}
              alt={
                typeof parentObject?.alt === "string"
                  ? parentObject.alt
                  : typeof parentObject?.imageAlt === "string"
                    ? parentObject.imageAlt
                    : label
              }
              style={{ objectPosition: currentPos }}
              className="h-full w-full object-cover"
            />
          </div>
          <p className="truncate font-mono text-[0.7rem] text-[#8d8d98] tabular-nums">
            {node.width && node.height
              ? `${node.width}×${node.height} px`
              : "Imagem"}
            {siblingObjectPosKey ? ` · ${currentPos}` : ""}
          </p>
        </div>
      );
    }

    if (typeof node === "boolean") {
      return (
        <div
          key={inputId}
          className="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.07] bg-[#101014] px-4 py-3"
        >
          <Label htmlFor={inputId} className="text-sm">
            {label}
          </Label>
          <Switch
            id={inputId}
            checked={node}
            onCheckedChange={(checked) => updateField(path, checked)}
          />
        </div>
      );
    }

    if (typeof node === "number") {
      return (
        <div key={inputId} className="flex flex-col gap-1.5">
          <Label htmlFor={inputId}>{label}</Label>
          <Input
            id={inputId}
            type="number"
            value={String(node)}
            onChange={(event) => {
              const parsed = Number(event.target.value);
              updateField(path, Number.isFinite(parsed) ? parsed : 0);
            }}
            className="tabular-nums"
          />
        </div>
      );
    }

    if (typeof node === "string") {
      const enumOptions = getScopedEnumOptions(pageKey, blockKey, fieldKey);
      if (enumOptions) {
        return (
          <div key={inputId} className="flex flex-col gap-1.5">
            <Label htmlFor={inputId}>{label}</Label>
            <select
              id={inputId}
              {...validation}
              value={node}
              onChange={(event) => updateField(path, event.target.value)}
              className={SELECT_CLASSES}
            >
              {enumOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {error && (
              <p className="field-error" id={inputId + "-error"}>
                {error}
              </p>
            )}
          </div>
        );
      }

      const maxLen = getFieldMaxLength(pageKey, blockKey, fieldKey);
      const isMultiline = MULTILINE_FIELDS.has(fieldKey) || node.length > 100;

      return (
        <div key={inputId} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={inputId}>{label}</Label>
            {maxLen && (
              <span
                className={cn(
                  "text-xs tabular-nums",
                  node.length > maxLen
                    ? "font-medium text-red-400"
                    : "text-[#8d8d98]",
                )}
              >
                {node.length}/{maxLen}
              </span>
            )}
          </div>
          {isMultiline ? (
            <textarea
              id={inputId}
              {...validation}
              data-testid={`field-${path.join(".")}`}
              value={node}
              rows={3}
              onChange={(event) => updateField(path, event.target.value)}
              className={TEXTAREA_CLASSES}
            />
          ) : (
            <Input
              id={inputId}
              {...validation}
              data-testid={`field-${path.join(".")}`}
              value={node}
              onChange={(event) => updateField(path, event.target.value)}
            />
          )}
          {error && (
            <p className="field-error" id={inputId + "-error"}>
              {error}
            </p>
          )}
        </div>
      );
    }

    if (Array.isArray(node)) {
      const fixed = isFixedListField(pageKey, blockKey, fieldKey);

      return (
        <div key={inputId} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#f4f4f6]">
              {label}{" "}
              <span className="font-normal text-[#8d8d98] tabular-nums">
                ({node.length})
              </span>
            </h3>
            {!fixed && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid={`add-item-${path.join(".")}`}
                onClick={() => {
                  const sample = node[0];
                  const next = createDefaultListItem(sample, node.length);
                  if (
                    path.length === 1 &&
                    fieldKey === "slides" &&
                    next &&
                    typeof next === "object"
                  ) {
                    delete (next as Record<string, unknown>).href;
                  }
                  updateField(path, [...node, next]);
                }}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Adicionar
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {node.map((entry, idx) => {
              const stableKey =
                entry &&
                typeof entry === "object" &&
                typeof (entry as { id?: unknown }).id === "string"
                  ? (entry as { id: string }).id
                  : `${inputId}-${idx}`;
              return (
                <div
                  key={stableKey}
                  className="flex flex-col gap-3 rounded-[14px] border border-white/[0.07] bg-[#121217] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[#ffd500] tabular-nums">
                      Item {idx + 1}
                    </span>
                    {!fixed && (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Subir item ${idx + 1}`}
                          data-testid={`move-up-${path.join(".")}-${idx}`}
                          disabled={idx === 0}
                          onClick={() =>
                            updateField(path, moveArrayItem(node, idx, idx - 1))
                          }
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Descer item ${idx + 1}`}
                          data-testid={`move-down-${path.join(".")}-${idx}`}
                          disabled={idx === node.length - 1}
                          onClick={() =>
                            updateField(path, moveArrayItem(node, idx, idx + 1))
                          }
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remover item ${idx + 1}`}
                          disabled={node.length <= 1}
                          onClick={() =>
                            updateField(
                              path,
                              node.filter((_, i) => i !== idx),
                            )
                          }
                          className="text-red-400 hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {renderNode(entry, fieldKey === "slides" ? "slide" : "item", [
                    ...path,
                    idx,
                  ])}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (node && typeof node === "object") {
      const obj = node as Record<string, unknown>;
      const slide = path.length === 2 && path[0] === "slides";
      return (
        <div
          key={inputId}
          className="flex flex-col gap-4 border-l border-white/[0.08] pl-4"
        >
          {path.length > 0 && !Number.isInteger(path[path.length - 1]) && (
            <h3 className="text-sm font-semibold text-[#f4f4f6]">{label}</h3>
          )}
          {slide && destination(obj, path)}
          {Object.entries(obj).map(([childKey, childValue]) =>
            slide && childKey === "href"
              ? null
              : renderNode(childValue, childKey, [...path, childKey], obj),
          )}
        </div>
      );
    }

    return null;
  }

  const banner =
    "bannerImage" in value ||
    ("image" in value &&
      "cta" in value &&
      blockKey === "cta" &&
      ["sobre", "fundacao", "cessao", "contato"].includes(pageKey));
  const pickerStillValid = picker
    ? getAtPath(value, picker.path) !== undefined
    : false;

  return (
    <div className="flex flex-col gap-5">
      {banner && destination(value, [])}
      {Object.entries(value).map(([key, fieldValue]) =>
        banner && key === "href"
          ? null
          : renderNode(fieldValue, key, [key], value),
      )}

      <MediaPicker
        open={Boolean(picker && pickerStillValid)}
        onOpenChange={(open) => {
          if (!open) setPicker(null);
        }}
        onSelect={handleMediaSelected}
        defaultFolder={defaultFolder}
        allowedKind={picker?.allowedKind ?? "image"}
        aspect={
          picker
            ? getMediaAspectForField(pageKey, blockKey, picker.fieldKey)
            : "16:9"
        }
        initialObjectPosition={picker?.currentObjectPosition ?? "50% 50%"}
        title={
          picker?.allowedKind === "video"
            ? "Selecionar vídeo MP4"
            : "Selecionar imagem"
        }
      />
    </div>
  );
}
