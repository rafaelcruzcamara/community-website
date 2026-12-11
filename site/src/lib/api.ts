const configuredUrl =
  import.meta.env.PUBLIC_API_URL?.trim() || "https://cms-c5az.onrender.com/api";
const parsedUrl = new URL(configuredUrl);
if (
  !["http:", "https:"].includes(parsedUrl.protocol) ||
  parsedUrl.username ||
  parsedUrl.password ||
  parsedUrl.search ||
  parsedUrl.hash
) {
  throw new Error(
    "PUBLIC_API_URL must be an HTTP(S) URL without credentials, query or fragment.",
  );
}
const API_URL = parsedUrl.href.replace(/\/$/, "");

export { API_URL };
