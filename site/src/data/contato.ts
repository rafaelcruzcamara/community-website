import { siteConfig } from "./site";
import type { ContactChannelData } from "../types/content";

export const contatoHeader = {
  kicker: "Canais de Atendimento",
  titlePrefix: "Estamos aqui para",
  highlight: "você.",
  subtitle:
    "Dúvidas, informações sobre eventos ou pedidos de oração. Escolha a melhor forma de falar com a gente.",
};

export const contatoChannels: ContactChannelData[] = [
  {
    id: "whatsapp",
    label: "Atendimento",
    title: "WhatsApp Oficial",
    lines: [siteConfig.contact.whatsappNumber],
    icon: "fa-brands fa-whatsapp",
    actionLabel: "Iniciar conversa",
    href: siteConfig.contact.whatsappUrl,
    external: true,
    kind: "link-card",
  },
  {
    id: "email",
    label: "Correspondência",
    title: "E-mail",
    lines: [siteConfig.contact.email],
    icon: "fa-regular fa-envelope",
    actionLabel: "Enviar mensagem",
    href: siteConfig.contact.emailUrl,
    external: false,
    kind: "link-card",
  },
  {
    id: "localizacao",
    label: "Onde estamos",
    title: "Nossa Casa",
    lines: [
      siteConfig.contact.addressTitle,
      siteConfig.contact.addressShortCity,
    ],
    icon: "fa-solid fa-location-dot",
    actionLabel: "Ver localização",
    actionIcon: "fa-solid fa-map-location-dot",
    href: siteConfig.contact.mapsUrl,
    external: true,
    kind: "location-card",
  },
];

export const contatoFooterCard = {
  title: "Será um prazer falar com você.",
  description:
    "Entre em contato conosco. Estamos à disposição para ajudar, tirar dúvidas e receber você.",
};
