import {
  IMAGE_MIME_TYPES,
  MEDIA_MAX_IMAGE_BYTES,
  MEDIA_MAX_VIDEO_BYTES,
  VIDEO_MIME_TYPES,
  type MediaAsset,
  type MediaFolder,
  type MediaKind,
  type MediaMimeType,
} from "@missao-servos/contracts";

const IMAGE_MIME_SET = new Set<string>(IMAGE_MIME_TYPES);
const VIDEO_MIME_SET = new Set<string>(VIDEO_MIME_TYPES);

export interface UploadMediaOptions {
  file: File;
  folder: MediaFolder;
  altDefault: string;
  onProgress?: (percent: number) => void;
}

export function validateClientFile(file: File): {
  kind: MediaKind;
  mimeType: MediaMimeType;
} {
  const mime = file.type.toLowerCase();
  if (mime === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
    throw new Error(
      "Arquivos SVG não são permitidos. Envie JPEG, PNG, WebP, AVIF ou MP4.",
    );
  }

  if (IMAGE_MIME_SET.has(mime)) {
    if (file.size <= 0 || file.size > MEDIA_MAX_IMAGE_BYTES) {
      throw new Error("A imagem deve ter no máximo 10 MB.");
    }
    return { kind: "image", mimeType: mime as MediaMimeType };
  }

  if (VIDEO_MIME_SET.has(mime)) {
    if (file.size <= 0 || file.size > MEDIA_MAX_VIDEO_BYTES) {
      throw new Error("O vídeo MP4 deve ter no máximo 25 MB.");
    }
    return { kind: "video", mimeType: "video/mp4" };
  }

  throw new Error(
    "Formato não suportado. Envie imagens JPEG, PNG, WebP, AVIF ou vídeo MP4.",
  );
}

function uploadFileWithProgress(
  options: {
    uploadMethod?: "PUT" | "POST_MULTIPART";
    uploadUrl: string;
    uploadFields?: Record<string, string>;
    file: File;
    mimeType: string;
    onProgress?: (percent: number) => void;
  },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const isMultipart =
      options.uploadMethod === "POST_MULTIPART" && options.uploadFields;

    xhr.open(isMultipart ? "POST" : "PUT", options.uploadUrl, true);
    if (!isMultipart) {
      xhr.setRequestHeader("Content-Type", options.mimeType);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        options.onProgress?.(100);
        resolve();
      } else {
        reject(new Error("Falha ao enviar o arquivo para o armazenamento."));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Erro de conexão durante o envio do arquivo. Tente novamente.",
        ),
      );
    };

    if (isMultipart && options.uploadFields) {
      const form = new FormData();
      for (const [key, value] of Object.entries(options.uploadFields)) {
        form.append(key, value);
      }
      form.append("file", options.file);
      xhr.send(form);
    } else {
      xhr.send(options.file);
    }
  });
}

export async function uploadMediaFile(
  options: UploadMediaOptions,
): Promise<MediaAsset> {
  const { kind, mimeType } = validateClientFile(options.file);
  options.onProgress?.(0);

  const presignRes = await fetch("/api/v1/admin/media/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      folder: options.folder,
      kind,
      mimeType,
      sizeBytes: options.file.size,
      altDefault: options.altDefault.trim().slice(0, 220),
    }),
  });

  const presignPayload = (await presignRes.json()) as {
    mediaId?: string;
    uploadMethod?: "PUT" | "POST_MULTIPART";
    uploadUrl?: string;
    uploadFields?: Record<string, string>;
    error?: { message?: string };
  };

  if (!presignRes.ok || !presignPayload.mediaId || !presignPayload.uploadUrl) {
    throw new Error(
      presignPayload.error?.message ?? "Não foi possível preparar o envio.",
    );
  }

  await uploadFileWithProgress({
    uploadMethod: presignPayload.uploadMethod,
    uploadUrl: presignPayload.uploadUrl,
    uploadFields: presignPayload.uploadFields,
    file: options.file,
    mimeType,
    onProgress: options.onProgress,
  });

  const confirmRes = await fetch("/api/v1/admin/media/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mediaId: presignPayload.mediaId }),
  });

  const confirmPayload = (await confirmRes.json()) as {
    media?: MediaAsset;
    error?: { message?: string };
  };

  if (!confirmRes.ok || !confirmPayload.media) {
    throw new Error(
      confirmPayload.error?.message ??
        "Não foi possível confirmar o arquivo enviado.",
    );
  }

  return confirmPayload.media;
}
