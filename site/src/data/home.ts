import type { ImageMetadata } from "astro";

import bannerPrincipalImg from "../assets/img/banner-principal-site.png";
import postPentImg from "../assets/img/post-pent.jpg";
import hallelPosterImg from "../assets/hallel/hallel-2026-poster.png";
import hallelImg from "../assets/img/hallel.jpg";
import caminhoImg from "../assets/img/caminho.jpg";
import bmDiaImg from "../assets/img/bm-dia.jpg";
import tercoImg from "../assets/img/terco.jpg";
import liveEspecialImg from "../assets/img/live-especial.jpg";

export interface CarouselSlide {
  image: ImageMetadata;
  alt: string;
  href?: string;
  external?: boolean;
}

export interface MissionCardItem {
  title: string;
  description: string;
  image: ImageMetadata;
  href: string;
}

export interface LiveCardItem {
  image: ImageMetadata;
  alt: string;
  tag: string;
  title: string;
  href: string;
}

export const carouselSlides: CarouselSlide[] = [
  {
    image: bannerPrincipalImg,
    alt: "Banner principal da Missão Servos",
  },
  {
    image: postPentImg,
    alt: "Novidades da Missão Servos",
  },
  {
    image: hallelPosterImg,
    alt: "Hallel 2026",
    href: "/hallel.html",
  },
];

export const missionCards: MissionCardItem[] = [
  {
    title: "Hallel",
    description: "Resgatando a juventude.",
    image: hallelImg,
    href: "/hallel.html",
  },
  {
    title: "Caminho de São José",
    description: "Peregrinação de fé e conversão.",
    image: caminhoImg,
    href: "/caminho.html",
  },
];

export const liveCards: LiveCardItem[] = [
  {
    image: bmDiaImg,
    alt: "Live de Oração",
    tag: "Toda Terça",
    title: "Bom dia com São José",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
  },
  {
    image: tercoImg,
    alt: "Pregação",
    tag: "Aos Sábados",
    title: "Terço das Famílias",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
  },
  {
    image: liveEspecialImg,
    alt: "Podcast",
    tag: "Lives especiais",
    title: "XIII Aniversário",
    href: "https://www.youtube.com/watch?v=bMxbhSoSlBM",
  },
];

export const socialLinks = [
  {
    href: "https://www.instagram.com/missaoservosdoespiritosanto/",
    icon: "fa-brands fa-instagram",
    label: "Instagram",
    className: "instagram",
  },
  {
    href: "https://www.facebook.com/missaoservosdoespiritosanto",
    icon: "fa-brands fa-facebook-f",
    label: "Facebook",
    className: "facebook",
  },
  {
    href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
    icon: "fa-brands fa-youtube",
    label: "YouTube",
    className: "youtube",
  },
  {
    href: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
    icon: "fa-solid fa-location-dot",
    label: "Nossa Casa",
    className: "location",
  },
];
