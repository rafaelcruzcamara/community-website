const DEFAULT_ALLOWED_MEDIA_ORIGINS = [
  "https://res.cloudinary.com",
  "https://media.servosdoespiritosanto.com",
] as const;

export function isSafeMediaUrl(
  rawUrl: string,
  baseHref: string,
  pageOrigin: string,
  extraAllowedOrigins: readonly string[] = DEFAULT_ALLOWED_MEDIA_ORIGINS,
): string | null {
  if (!rawUrl.trim()) return null;

  let resolved: URL;
  try {
    resolved = new URL(rawUrl, baseHref);
  } catch {
    return null;
  }

  if (resolved.username || resolved.password) {
    return null;
  }

  if (resolved.origin === pageOrigin) {
    return resolved.protocol === "http:" || resolved.protocol === "https:"
      ? resolved.href
      : null;
  }

  if (resolved.protocol !== "https:") {
    return null;
  }

  return extraAllowedOrigins.includes(resolved.origin) ? resolved.href : null;
}
