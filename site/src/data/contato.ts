import contatoSaoJoseImg from "../assets/images/home/Contato-Sao-Jose.webp";
import capelaInteriorFotoImg from "../assets/images/chacara/1.webp";
import { siteConfig } from "./site";
import type { BannerCtaData, ContactChannelData } from "../types/content";

export const contatoHeader = {
  title: "Fale Conosco",
  subtitle: "Dúvidas, informações sobre eventos, retiros ou pedidos de oração.",
};

export const contatoChannels: ContactChannelData[] = [
  {
    id: "whatsapp",
    label: "Atendimento",
    title: "WhatsApp Oficial",
    lines: [siteConfig.contact.whatsappNumber],
    description:
      "Atendimento direto para dúvidas sobre eventos, retiros, vocacional e pedidos de oração.",
    icon: "fa-brands fa-whatsapp",
    actionLabel: "Iniciar Conversa",
    href: siteConfig.contact.whatsappUrl,
    external: true,
    kind: "link-card",
    variant: "dark",
  },
  {
    id: "email",
    label: "Correspondência",
    title: "E-mail",
    lines: [siteConfig.contact.email],
    description:
      "Para correspondência institucional, convites de missão e envio de documentos.",
    icon: "fa-regular fa-envelope",
    actionLabel: "Enviar E-mail",
    href: siteConfig.contact.emailUrl,
    external: false,
    kind: "link-card",
    variant: "outline",
  },
  {
    id: "localizacao",
    label: "Onde estamos",
    title: "Nossa Casa",
    lines: [siteConfig.contact.addressTitle, siteConfig.contact.addressCity],
    description:
      "Sede da Missão Servos, aberta para encontros comunitários, adoração e retiros.",
    icon: "fa-solid fa-location-dot",
    actionLabel: "Ver no Mapa",
    href: siteConfig.contact.mapsUrl,
    external: true,
    kind: "location-card",
    variant: "outline",
  },
];

export const contatoWelcome = {
  title: "Será um prazer falar com você",
  subtitle: "Atendimento fraterno e direto.",
  description:
    "Entre em contato pelo canal que for mais prático para você. Nossa equipe missionária está à disposição para acolher suas intenções, tirar dúvidas sobre a comunidade e receber você em nossa casa.",
  image: contatoSaoJoseImg,
  imageAlt: "Ilustração de São José com símbolos de contato da Missão Servos",
};

export const contatoBanner: BannerCtaData = {
  id: "contato-missao-cta",
  badge: "",
  title: "CAMINHE COM A MISSÃO",
  description:
    "Acompanhe os próximos encontros ou torne-se um benfeitor desta obra de Deus.",
  image: capelaInteriorFotoImg,
  alt: "Interior da Capela da Missão Servos",
  cta: {
    label: "Ver Eventos",
    href: "/eventos.html",
    variant: "yellow",
  },
  secondaryCta: {
    label: "Ajude a Obra",
    href: "/socio.html",
    variant: "outline-white",
  },
};
