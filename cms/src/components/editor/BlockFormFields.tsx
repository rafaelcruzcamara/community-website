"use client";

import type {
  MediaAsset,
  MediaKind,
  PageKey,
} from "@missao-servos/contracts";
import {
  ArrowDown,
  ArrowUp,
  Film,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { MediaPicker } from "@/components/media/MediaPicker";
import { MEDIA_ASPECT_CLASSES } from "@/components/media/focal-point";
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
    cursor[leafKey] = nextValue;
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

export function BlockFormFields({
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

  function renderNode(
    node: unknown,
    fieldKey: string,
    path: Array<string | number>,
    parentObject?: Record<string, unknown>,
  ) {
    const inputId = `field-${path.join("-")}`;
    const label = getFieldLabel(fieldKey);

    // 1a. Video URL inside { type: "video", src: "..." }
    if (
      typeof node === "string" &&
      fieldKey === "src" &&
      parentObject?.type === "video"
    ) {
      return (
        <div
          key={inputId}
          className="flex flex-col gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--black)]">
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
              className="min-h-[44px] bg-[var(--white)]"
            >
              <Film className="size-4" aria-hidden="true" />
              Trocar vídeo
            </Button>
          </div>
          {node && (
            <div className="max-w-sm overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[var(--black)]">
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

    // 1b. Media reference ({ src, width?, height? })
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
          className="flex flex-col gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[var(--black)]">
              {label}
            </span>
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
              className="min-h-[44px] bg-[var(--white)]"
            >
              <ImagePlus className="size-4" aria-hidden="true" />
              Trocar foto
            </Button>
          </div>
          <div
            className={cn(
              "max-w-sm overflow-hidden rounded-[5px] border border-[var(--border-light)] bg-[var(--black)]",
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
          <p className="truncate text-xs tabular-nums text-[var(--muted)]">
            {node.width && node.height
              ? `${node.width}×${node.height} px`
              : "Imagem selecionada"}
            {siblingObjectPosKey ? ` · Ponto focal: ${currentPos}` : ""}
          </p>
        </div>
      );
    }

    // 2. Boolean
    if (typeof node === "boolean") {
      return (
        <div
          key={inputId}
          className="flex items-center justify-between gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] px-3.5 py-2.5"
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

    // 3. Number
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
            className="min-h-[44px] bg-[var(--white)] tabular-nums"
          />
        </div>
      );
    }

    // 4. String (scoped enum select | textarea | input)
    if (typeof node === "string") {
      const enumOptions = getScopedEnumOptions(pageKey, blockKey, fieldKey);
      if (enumOptions) {
        return (
          <div key={inputId} className="flex flex-col gap-1.5">
            <Label htmlFor={inputId}>{label}</Label>
            <select
              id={inputId}
              value={node}
              onChange={(event) => updateField(path, event.target.value)}
              className="min-h-[44px] rounded-[5px] border border-input bg-[var(--white)] px-3 py-2 text-sm text-[var(--text)]"
            >
              {enumOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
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
                    ? "font-semibold text-[var(--danger)]"
                    : "text-[var(--muted)]",
                )}
              >
                {node.length} / {maxLen}
              </span>
            )}
          </div>
          {isMultiline ? (
            <textarea
              id={inputId}
              data-testid={`field-${path.join(".")}`}
              value={node}
              rows={3}
              onChange={(event) => updateField(path, event.target.value)}
              className="w-full rounded-[5px] border border-input bg-[var(--white)] px-3 py-2 text-sm leading-[1.6] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]"
            />
          ) : (
            <Input
              id={inputId}
              data-testid={`field-${path.join(".")}`}
              value={node}
              onChange={(event) => updateField(path, event.target.value)}
              className="min-h-[44px] bg-[var(--white)]"
            />
          )}
        </div>
      );
    }

    // 5. Array (repeatable vs fixed tuple)
    if (Array.isArray(node)) {
      const fixed = isFixedListField(pageKey, blockKey, fieldKey);

      return (
        <div key={inputId} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--black)]">
              {label}{" "}
              <span className="font-normal tabular-nums text-[var(--muted)]">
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
                  updateField(path, [
                    ...node,
                    createDefaultListItem(sample, node.length),
                  ]);
                }}
                className="min-h-[44px]"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Adicionar item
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
                  className="flex flex-col gap-3 rounded-[5px] border border-[var(--border-light)] bg-[var(--white)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent-on-light)] tabular-nums">
                      Item {idx + 1}
                      {fixed ? " (posição fixa)" : ""}
                    </span>
                    {!fixed && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Subir item ${idx + 1}`}
                          data-testid={`move-up-${path.join(".")}-${idx}`}
                          disabled={idx === 0}
                          onClick={() =>
                            updateField(path, moveArrayItem(node, idx, idx - 1))
                          }
                          className="min-h-[44px]"
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                          Subir
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Descer item ${idx + 1}`}
                          data-testid={`move-down-${path.join(".")}-${idx}`}
                          disabled={idx === node.length - 1}
                          onClick={() =>
                            updateField(path, moveArrayItem(node, idx, idx + 1))
                          }
                          className="min-h-[44px]"
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                          Descer
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Remover item ${idx + 1}`}
                          disabled={node.length <= 1}
                          onClick={() =>
                            updateField(
                              path,
                              node.filter((_, i) => i !== idx),
                            )
                          }
                          className="min-h-[44px] min-w-[44px] text-[var(--danger)]"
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

    // 6. Nested plain object
    if (node && typeof node === "object") {
      const obj = node as Record<string, unknown>;
      return (
        <div
          key={inputId}
          className="flex flex-col gap-4 rounded-[5px] border border-[var(--border-light)] bg-[var(--gray-bg)] p-4"
        >
          {path.length > 0 && !Number.isInteger(path[path.length - 1]) && (
            <h3 className="text-sm font-bold text-[var(--black)]">{label}</h3>
          )}
          {Object.entries(obj).map(([childKey, childValue]) =>
            renderNode(childValue, childKey, [...path, childKey], obj),
          )}
        </div>
      );
    }

    return null;
  }

  const pickerStillValid = picker
    ? getAtPath(value, picker.path) !== undefined
    : false;

  return (
    <div className="flex flex-col gap-5">
      {Object.entries(value).map(([key, fieldValue]) =>
        renderNode(fieldValue, key, [key], value),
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
            : "Selecionar imagem e ponto focal"
        }
      />
    </div>
  );
}
