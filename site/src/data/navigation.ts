import type { FooterColumn, NavItem } from "../types/content";
import { siteConfig } from "./site";

export const headerNavLeft: NavItem[] = [
  {
    type: "link",
    key: "index",
    label: "Início",
    href: "/",
  },
  {
    type: "dropdown",
    id: "nav-missao",
    label: "A Missão",
    keys: ["sobre", "fundacao"],
    items: [
      {
        key: "sobre",
        label: "Quem Somos e Carisma",
        description: "Nossa essência, caminho vocacional e pertenças",
        href: "/sobre.html",
      },
      {
        key: "fundacao",
        label: "Fundação e Fundadores",
        description: "A história e a origem da Missão Servos",
        href: "/fundacao.html",
      },
    ],
  },
  {
    type: "dropdown",
    id: "nav-frentes",
    label: "Frentes e Espaços",
    keys: ["caminho", "hallel", "cessao"],
    items: [
      {
        key: "caminho",
        label: "Caminho de São José",
        description: "Retiro itinerante de 56 km e 3 dias de fé",
        href: "/caminho.html",
      },
      {
        key: "hallel",
        label: "Hallel",
        description: "Acampamento jovem de música, adoração e resgate",
        href: "/hallel.html",
      },
      {
        key: "cessao",
        label: "Chácara e Retiros",
        description: "Estrutura completa para retiros de paróquias e grupos",
        href: "/cessao.html",
      },
    ],
  },
];

export const headerNavRight: NavItem[] = [
  {
    type: "link",
    key: "eventos",
    label: "Eventos",
    href: "/eventos.html",
  },
  {
    type: "link",
    key: "contato",
    label: "Contato",
    href: "/contato.html",
  },
];

export const headerCta = {
  key: "socio" as const,
  label: "Ajude a Obra",
  href: "/socio.html",
};

export const footerColumns: FooterColumn[] = [
  {
    title: "A Missão",
    links: [
      { label: "Quem Somos", href: "/sobre.html" },
      { label: "Carisma", href: "/sobre.html#carisma" },
      { label: "Fundação e Fundadores", href: "/fundacao.html" },
    ],
  },
  {
    title: "Frentes e Serviços",
    links: [
      { label: "Caminho de São José", href: "/caminho.html" },
      { label: "Hallel", href: "/hallel.html" },
      { label: "Chácara para Retiros", href: "/cessao.html" },
      { label: "Agenda e Eventos", href: "/eventos.html" },
    ],
  },
  {
    title: "Participe e Contato",
    links: [
      { label: "Seja Benfeitor", href: "/socio.html" },
      { label: "Fale Conosco", href: "/contato.html" },
      {
        label: siteConfig.contact.whatsappNumber,
        href: siteConfig.contact.whatsappUrl,
        external: true,
        icon: "fa-brands fa-whatsapp",
      },
      {
        label: siteConfig.contact.email,
        href: siteConfig.contact.emailUrl,
        icon: "fa-regular fa-envelope",
      },
    ],
  },
];
