import type { APIRoute } from "astro";
import { getPublishedEvents } from "../services/events";

export const GET: APIRoute = async ({ site }) => {
  const pages = [
    "/",
    "/fundacao.html",
    "/sobre.html",
    "/caminho.html",
    "/hallel.html",
    "/cessao.html",
    "/contato.html",
    "/socio.html",
    "/eventos.html",
  ];
  const events = await getPublishedEvents();
  const paths = [
    ...pages,
    ...events.map((event) => `/eventos/${event.slug}.html`),
  ];
  const escape = (value: string) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${escape(new URL(path, site).href)}</loc></url>`).join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
