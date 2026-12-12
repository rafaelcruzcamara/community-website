/**
 * Retorna a classe de ícone correspondente ao destino do link
 * (Instagram, YouTube, Facebook, WhatsApp, Mapa ou página web).
 */
export function getDestinationIcon(href: string): string {
  const lower = href.toLowerCase();
  if (lower.includes("instagram.com")) return "fa-brands fa-instagram";
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "fa-brands fa-youtube";
  }
  if (lower.includes("facebook.com")) return "fa-brands fa-facebook-f";
  if (lower.includes("wa.me") || lower.includes("whatsapp.com")) {
    return "fa-brands fa-whatsapp";
  }
  if (lower.includes("maps.app.goo.gl") || lower.includes("google.com/maps")) {
    return "fa-solid fa-location-dot";
  }
  return "fa-solid fa-globe";
}
