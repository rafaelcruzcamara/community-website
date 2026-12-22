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
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#9e9ea9]">
          Clique na imagem para ajustar o foco ({aspect}).
        </p>
        <div className="flex items-center gap-2">
          <span
            data-testid="focal-point-value"
            className="rounded-[8px] border border-white/10 bg-[#101014] px-2.5 py-1 font-mono text-[0.7rem] font-medium text-[#e4e4e7] tabular-nums"
          >
            {formatObjectPosition(point)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onChange("50% 50%")}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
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
          "relative w-full cursor-crosshair overflow-hidden rounded-[12px] border border-white/10 bg-[#0a0a0c] select-none touch-none focus-visible:ring-2 focus-visible:ring-ring",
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
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0a0a0c] bg-[#ffd500] p-1 text-[#0a0a0c]"
        >
          <Crosshair className="size-4" />
        </span>
      </div>
    </div>
  );
}
