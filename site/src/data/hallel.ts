import hallelPalcoImg from "../assets/images/hallel/hallel-palco.jpg";
import abraco1Img from "../assets/images/hallel/abraco-1.jpeg";
import felipePosterImg from "../assets/images/hallel/felipe-poster.png";
import abraco2Img from "../assets/images/hallel/abraco-2.jpeg";
import cruzImg from "../assets/images/hallel/cruz.jpeg";
import type { ManagedImageSource } from "../types/content";

export const hallelHero = {
  title: "HALLEL",
  subtitle: "O RESGATE",
  description:
    "Três dias de acampamento, som no talo e uma experiência que vai explodir sua mente.",
  topTape: "HALLEL 2026 /// HALLEL 2026 /// HALLEL 2026 ///",
  bottomTape: "JUVENTUDE SENTINELA /// OUSADIA /// FOGO ///",
  ctaLabel: "VER A VIBE",
  ctaHref: "#galeria",
  backgroundImage: hallelPalcoImg,
  backgroundAlt: "Palco e juventude no Hallel",
};

export const hallelMarquee =
  "MÚSICA • ADORAÇÃO • CAMPING • AMIZADE • FOGO DO ESPÍRITO";

export const hallelGalleryHeader = {
  titlePrefix: "MOMENTOS",
  titleHighlight: "REAIS",
  subtitle: "Se liga no que rola quando a gente se encontra.",
};

export type HallelTile =
  | {
      id: string;
      type: "image";
      image: ManagedImageSource;
      alt: string;
      tag?: string;
      layout?: "wide" | "fill" | "square" | "default";
    }
  | {
      id: string;
      type: "video";
      src: string;
      tag?: string;
      layout?: "wide" | "fill" | "square" | "default";
    };

export const hallelTiles: HallelTile[] = [
  {
    id: "palco",
    type: "image",
    image: hallelPalcoImg,
    alt: "Hallel Palco",
    tag: "youth 2025",
    layout: "wide",
  },
  {
    id: "lual",
    type: "video",
    src: "/media/videos/hallel-lual.mp4",
    tag: "Lual",
    layout: "fill",
  },
  {
    id: "galera",
    type: "image",
    image: abraco1Img,
    alt: "Galera reunida no Hallel",
    layout: "default",
  },
  {
    id: "encontro",
    type: "video",
    src: "/media/videos/hallel-encontro.mp4",
    layout: "default",
  },
  {
    id: "oracao",
    type: "image",
    image: abraco2Img,
    alt: "Momento de oração no Hallel",
    layout: "default",
  },
  {
    id: "adoracao",
    type: "image",
    image: felipePosterImg,
    alt: "Show e luzes no Hallel",
    tag: "Adoração e alegria",
    layout: "wide",
  },
  {
    id: "cruz",
    type: "image",
    image: cruzImg,
    alt: "Cruz no acampamento Hallel",
    layout: "fill",
  },
];

export const hallelCta = {
  title: "VAI FICAR DE FORA?",
  buttonLabel: "CONSULTAR INSCRIÇÕES",
  href: "https://wa.me/5565992237716?text=Ol%C3%A1%2C%20gostaria%20de%20informa%C3%A7%C3%B5es%20sobre%20as%20inscri%C3%A7%C3%B5es%20do%20Hallel.",
};
