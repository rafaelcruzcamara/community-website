import type { MediaFolder } from "@missao-servos/contracts";

export interface FocalPoint {
  x: number;
  y: number;
}

const KEYWORD_X: Record<string, number> = {
  left: 0,
  center: 50,
  right: 100,
};

const KEYWORD_Y: Record<string, number> = {
  top: 0,
  center: 50,
  bottom: 100,
};

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function parseToken(token: string, lookup: Record<string, number>): number {
  if (token in lookup) {
    return lookup[token] ?? 50;
  }
  if (token.endsWith("%")) {
    const numeric = Number.parseFloat(token.slice(0, -1));
    if (Number.isFinite(numeric)) return clampPercent(numeric);
  }
  return 50;
}

export function parseObjectPosition(value: string): FocalPoint {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed === "center") {
    return { x: 50, y: 50 };
  }
  const parts = trimmed.split(/\s+/);
  const rawX = parts[0] ?? "center";
  const rawY = parts[1] ?? "center";
  return {
    x: parseToken(rawX, KEYWORD_X),
    y: parseToken(rawY, KEYWORD_Y),
  };
}

export function formatObjectPosition(point: FocalPoint): string {
  return `${clampPercent(point.x)}% ${clampPercent(point.y)}%`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const MEDIA_FOLDER_LABELS: Record<MediaFolder, string> = {
  home: "Página Inicial",
  sobre: "Quem Somos",
  fundacao: "Fundação",
  caminho: "Caminho de São José",
  hallel: "Hallel",
  chacara: "Chácara",
  socio: "Benfeitor",
  contato: "Contato",
  ads: "Anúncios",
  eventos: "Eventos",
  brand: "Marca",
};

export const MEDIA_ASPECT_CLASSES = {
  "16:9": "aspect-video",
  "4:3": "aspect-[4/3]",
  "3:4": "aspect-[3/4]",
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "3:1": "aspect-[3/1]",
} as const;

export type MediaAspectPreset = keyof typeof MEDIA_ASPECT_CLASSES;
