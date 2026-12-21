import hallelBannerHomeImg from "../assets/images/hallel/hhh.webp";
import hallelPalcoImg from "../assets/images/hallel/hallel-palco.jpg";
import cruzImg from "../assets/images/hallel/cruz.jpeg";
import abraco1Img from "../assets/images/hallel/abraco-1.jpeg";
import abraco2Img from "../assets/images/hallel/abraco-2.jpeg";
import fogueiraHallelImg from "../assets/images/home/fogueirahallel.png";

import iconCampfire from "../assets/images/hallel/icon-3d-campfire.png";
import iconCross from "../assets/images/hallel/icon-3d-cross.png";
import iconGuitar from "../assets/images/hallel/icon-3d-guitar.png";
import iconTent from "../assets/images/hallel/icon-3d-tent.png";
import iconFlame from "../assets/images/hallel/icon-3d-flame.png";
import iconMic from "../assets/images/hallel/icon-3d-mic.png";

import type { ManagedImageSource } from "../types/content";

export const HALLEL_WHATSAPP_URL =
  "https://wa.me/5565992237716?text=Ol%C3%A1%2C%20gostaria%20de%20informa%C3%A7%C3%B5es%20sobre%20as%20inscri%C3%A7%C3%B5es%20do%20Hallel.";

export const hallelMeta = {
  title: "Hallel 2026 | Missão Servos",
  description:
    "Três dias de acampamento, música e adoração. Chácara São José, Nossa Senhora do Livramento — MT.",
};

export const hallelHero = {
  srTitle: "Hallel — Missão Servos",
  bannerImage: hallelBannerHomeImg,
  bannerAlt: "Jovens em abraço e oração no Hallel",
};

export const hallelStatements = {
  opening: {
    quote:
      "“Jovens de todos os continentes, não tenhais medo de ser os santos do novo milênio!”",
    author: "São João Paulo II",
  },
  closing: {
    quote: "Não é só um evento. É um resgate.",
  },
};

export interface HallelMediaItem {
  id: string;
  row: "top" | "middle" | "bottom";
  type: "image" | "video";
  ariaLabel: string;
  objectPosition?: string;
  image?: ManagedImageSource;
  alt?: string;
  src?: string;
  poster?: ManagedImageSource;
}

export const hallelMedia: HallelMediaItem[] = [
  {
    id: "louvor",
    row: "top",
    type: "image",
    ariaLabel: "Abrir foto: Louvor no Hallel",
    objectPosition: "center 65%",
    image: hallelPalcoImg,
    alt: "Juventude reunida com mãos erguidas no louvor do Hallel",
  },
  {
    id: "lual",
    row: "top",
    type: "video",
    ariaLabel: "Abrir vídeo: Lual no Hallel",
    src: "/media/videos/hallel-lual.mp4",
    poster: fogueiraHallelImg,
    alt: "Vídeo do lual ao redor da fogueira no Hallel",
  },
  {
    id: "adoracao",
    row: "middle",
    type: "image",
    ariaLabel: "Abrir foto: Adoração diante da cruz",
    objectPosition: "center 20%",
    image: cruzImg,
    alt: "Jovens com as mãos estendidas em direção à cruz",
  },
  {
    id: "resgate",
    row: "middle",
    type: "image",
    ariaLabel: "Abrir foto: Abraço fraterno no Hallel",
    objectPosition: "center 18%",
    image: abraco1Img,
    alt: "Abraço fraterno durante o acampamento Hallel",
  },
  {
    id: "recomeco",
    row: "middle",
    type: "image",
    ariaLabel: "Abrir foto: Momento de oração no Hallel",
    objectPosition: "center 18%",
    image: abraco2Img,
    alt: "Duas jovens em abraço durante momento de oração",
  },
  {
    id: "encontro",
    row: "bottom",
    type: "video",
    ariaLabel: "Abrir vídeo: Encontro no Hallel",
    src: "/media/videos/hallel-encontro.mp4",
    poster: hallelPalcoImg,
    alt: "Vídeo dos momentos de encontro no Hallel",
  },
  {
    id: "fogueira",
    row: "bottom",
    type: "image",
    ariaLabel: "Abrir foto: Fogueira no acampamento",
    objectPosition: "center center",
    image: fogueiraHallelImg,
    alt: "Jovens ao redor da fogueira à noite",
  },
];

export const hallelMorphIcons = [
  iconCampfire,
  iconCross,
  iconGuitar,
  iconTent,
  iconFlame,
  iconMic,
];

export const hallelCta = {
  title: "Faça parte da próxima edição.",
  description:
    "Datas, lista do que levar e inscrições diretamente com nossa equipe pelo WhatsApp.",
  buttonLabel: "CONSULTAR INSCRIÇÕES",
  href: HALLEL_WHATSAPP_URL,
};

export const hallelFooterLinks = [
  { label: "Início", href: "/" },
  { label: "Sobre", href: "/sobre.html" },
  { label: "Eventos", href: "/eventos.html" },
  { label: "Contato", href: "/contato.html" },
];
