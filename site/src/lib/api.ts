export function validateHttpBaseUrl(rawUrl: string, label: string): string {
  const trimmed = rawUrl.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error(`${label} must be a valid HTTP(S) URL.`);
  }
  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    throw new Error(
      `${label} must be an HTTP(S) URL without credentials, query or fragment.`,
    );
  }
  return parsedUrl.href.replace(/\/+$/, "");
}

export function getConfiguredApiUrl(): string | undefined {
  const explicitApiUrl = (
    import.meta.env?.PUBLIC_API_URL ??
    process.env.PUBLIC_API_URL ??
    ""
  ).trim();
  if (explicitApiUrl) {
    return validateHttpBaseUrl(explicitApiUrl, "PUBLIC_API_URL");
  }

  const explicitCmsUrl = (
    import.meta.env?.PUBLIC_CMS_URL ??
    process.env.PUBLIC_CMS_URL ??
    ""
  ).trim();
  if (explicitCmsUrl) {
    return `${validateHttpBaseUrl(explicitCmsUrl, "PUBLIC_CMS_URL")}/api`;
  }

  return undefined;
}
