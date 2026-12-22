"use client";

import { Crosshair, RotateCcw } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  MEDIA_ASPECT_CLASSES,
  formatObjectPosition,
  parseObjectPosition,
  type MediaAspectPreset,
} from "./focal-point";

interface FocalPointPickerProps {
  src: string;
  alt: string;
  value: string;
  onChange: (nextObjectPosition: string) => void;
  aspect?: MediaAspectPreset;
  className?: string;
}

export function FocalPointPicker({
  src,
  alt,
  value,
  onChange,
  aspect = "16:9",
  className,
}: FocalPointPickerProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const point = parseObjectPosition(value);

  function updateFromClientCoords(clientX: number, clientY: number) {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    onChange(formatObjectPosition({ x, y }));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    updateFromClientCoords(event.clientX, event.clientY);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    updateFromClientCoords(event.clientX, event.clientY);
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 5 : 2;
    let nextX = point.x;
    let nextY = point.y;

    switch (event.key) {
      case "ArrowLeft":
        nextX -= step;
        break;
      case "ArrowRight":
        nextX += step;
        break;
      case "ArrowUp":
        nextY -= step;
        break;
      case "ArrowDown":
        nextY += step;
        break;
      case "Home":
        nextX = 50;
        nextY = 50;
        break;
      default:
        return;
    }

    event.preventDefault();
    onChange(formatObjectPosition({ x: nextX, y: nextY }));
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--text-soft)]">
          Clique na foto (ou use as setas) para ajustar o ponto principal ({aspect}).
        </p>
        <div className="flex items-center gap-2">
          <span
            data-testid="focal-point-value"
            className="rounded-[5px] border border-[var(--border-light)] bg-[var(--surface-warm)] px-2 py-1 text-xs font-semibold tabular-nums text-[var(--black)]"
          >
            {formatObjectPosition(point)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange("50% 50%")}
            className="min-h-[36px]"
          >
            <RotateCcw className="size-3.5" />
            Centralizar
          </Button>
        </div>
      </div>

      <div
        ref={frameRef}
        role="slider"
        tabIndex={0}
        aria-label="Seletor de ponto focal da imagem"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={point.x}
        aria-valuetext={`Horizontal ${point.x}%, vertical ${point.y}%`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative w-full cursor-crosshair overflow-hidden rounded-[5px] border border-[var(--border-strong)] bg-[#141311] select-none touch-none focus-visible:outline-2 focus-visible:outline-[var(--accent-on-light)]",
          MEDIA_ASPECT_CLASSES[aspect],
        )}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{ objectPosition: formatObjectPosition(point) }}
          className="h-full w-full object-cover"
        />
        <span
          aria-hidden="true"
          style={{ left: `${point.x}%`, top: `${point.y}%` }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--black)] bg-[var(--yellow)] p-1 text-[var(--black)]"
        >
          <Crosshair className="size-4" />
        </span>
      </div>
    </div>
  );
}
