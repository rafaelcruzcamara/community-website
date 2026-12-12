import bannerPrincipalImg from "../assets/images/home/banner-principal.png";
import postPentImg from "../assets/images/home/post-pent.jpg";
import hallelPosterImg from "../assets/images/hallel/hallel-2026-poster.png";
import caminhoDestaqueImg from "../assets/images/home/caminho-destaque.jpg";
import vidaMissaoImg from "../assets/images/home/vida-missao.jpg";
import missionariosVeteranosImg from "../assets/images/home/missionarios-veteranos.jpg";
import retirosBannerImg from "../assets/images/home/retiros-banner.png";
import grupoOracaoImg from "../assets/images/home/grupo-oracao.jpg";
import hallelPalcoImg from "../assets/images/hallel/hallel-palco.jpg";
import caminhoCardImg from "../assets/images/home/caminho-card.jpg";
import liveBastidoresImg from "../assets/images/home/live-bastidores.jpg";
import liveBomDiaImg from "../assets/images/home/live-bom-dia.jpg";
import liveTercoImg from "../assets/images/home/live-terco.jpg";
import liveEspecialImg from "../assets/images/home/live-especial.jpg";

import caminhoAvatar1Img from "../assets/images/caminho/cap-02-trajeto.webp";
import caminhoAvatar2Img from "../assets/images/caminho/album-04.jpg";
import caminhoAvatar3Img from "../assets/images/caminho/cap-01-partida.webp";
import robsonAvatarImg from "../assets/images/fundacao/robson-mialho.png";
import iranyAvatarImg from "../assets/images/fundacao/irany-cruz.png";
import comunidadeVidaAvatarImg from "../assets/images/sobre/comunidade-vida.png";
import hallelAvatar1Img from "../assets/images/hallel/abraco-1.jpeg";
import hallelAvatar2Img from "../assets/images/hallel/abraco-2.jpeg";
import hallelAvatar3Img from "../assets/images/hallel/cruz.jpeg";

import type {
  BannerCtaData,
  CarouselSlideData,
  EditorialCardData,
  MediaCardData,
  StatItemData,
} from "../types/content";

export const carouselSlides: CarouselSlideData[] = [
  {
    id: "banner-principal",
    image: bannerPrincipalImg,
    alt: "Banner principal da Missão Servos",
  },
  {
    id: "novidades-missao",
    image: postPentImg,
    alt: "Novidades da Missão Servos",
  },
  {
    id: "hallel-2026",
    image: hallelPosterImg,
    alt: "Hallel 2026",
    href: "/hallel.html",
  },
];

export const heroFeaturedCard: MediaCardData = {
  id: "hero-caminho",
  badge: "Passos de conversão",
  title: "Caminho de São José",
  description:
    "Retiro itinerante de silêncio, oração e superação rumo ao Vale.",
  image: caminhoDestaqueImg,
  alt: "Peregrinos no Caminho de São José",
  ratio: "4:3",
  objectPosition: "center 28%",
  href: "/caminho.html",
  ariaLabel: "Ir para Caminho de São José",
  avatars: [
    {
      image: caminhoAvatar1Img,
      alt: "Crucifixo na caminhada",
      objectPosition: "center center",
    },
    {
      image: caminhoAvatar2Img,
      alt: "Cruz erguida no Caminho de São José",
      objectPosition: "center 30%",
    },
    {
      image: caminhoAvatar3Img,
      alt: "Peregrino na partida do Caminho",
      objectPosition: "center 25%",
    },
  ],
  avatarCount: "56 km",
};

export const heroStackedCards: MediaCardData[] = [
  {
    id: "hero-vida-missao",
    badge: "Dia a dia",
    title: "Como é a vida na missão?",
    description: "Oração, vida fraterna e serviço na Casa de Missão.",
    image: vidaMissaoImg,
    alt: "Dia a dia dos missionários na casa de missão",
    ratio: "16:9",
    objectPosition: "center 18%",
    href: "https://www.instagram.com/stories/highlights/17958444134217497/",
    external: true,
  },
  {
    id: "hero-missionarios",
    badge: "Quem Somos",
    title: "Conheça os missionários",
    description: "Rostos de uma entrega total ao anúncio do Evangelho.",
    image: missionariosVeteranosImg,
    alt: "Missionários da Missão Servos",
    ratio: "16:9",
    objectPosition: "center 18%",
    href: "https://www.instagram.com/p/DSNX-UqgKSB/",
    external: true,
    ariaLabel: "Ver missionários no Instagram",
    avatars: [
      {
        image: robsonAvatarImg,
        alt: "Robson Mialho",
        objectPosition: "center 15%",
      },
      {
        image: iranyAvatarImg,
        alt: "Irany Cruz",
        objectPosition: "center 15%",
      },
      {
        image: comunidadeVidaAvatarImg,
        alt: "Missionária da Comunidade de Vida",
        objectPosition: "center 15%",
      },
    ],
    avatarCount: "+50",
  },
];

export const retirosBanner: BannerCtaData = {
  id: "home-retiros",
  badge: "Espaço para Retiros",
  title: "FAÇA o seu RETIRO",
  highlight: "CONOSCO.",
  description:
    "Ambiente de silêncio, oração e estrutura completa para sua comunidade ou paróquia.",
  image: retirosBannerImg,
  alt: "Chácara São José pronta para retiros",
  cta: {
    label: "Saiba Mais",
    href: "/cessao.html",
    variant: "yellow",
    icon: "fa-solid fa-arrow-right",
  },
};

export const missionIntroCard: EditorialCardData = {
  id: "home-missao-intro",
  badge: "Nossa Missão",
  badgeVariant: "black",
  title: "Aonde Mandar Eu irei.",
  description:
    'A ordem dada aos doze, "Ide por todo o mundo, anunciai a Boa Nova a toda criatura” (Mc 16,15), nos impulsiona, a inspirados pelo Espírito Santo, responder a esse mandato do Senhor através de: grupos de oração, retiros, encontros, atendimento de oração, oração nas casas, evangelização nas escolas, projetos com crianças e adultos etc.',
  theme: "light",
};

export const prayerGroupCard: MediaCardData = {
  id: "home-grupo-oracao",
  badge: "Grupo de Oração",
  title: "Evangelizando os que mais necessitam.",
  description: "Encontros abertos de oração, pregação e acolhida fraterna.",
  image: grupoOracaoImg,
  alt: "Grupo de oração da Missão Servos",
  ratio: "16:9",
  objectPosition: "center 25%",
  href: "https://www.instagram.com/s/aGlnaGxpZ2h0OjE4MzU1ODQyNDQyMDIwNDUy?story_media_id=3785252547443355528&igsh=MW1pZ2JmYWdzNGd5dg%3D%3D",
  external: true,
};

export const missionCards: MediaCardData[] = [
  {
    id: "mission-hallel",
    badge: "Juventude",
    title: "Hallel",
    description: "Resgatando a juventude.",
    image: hallelPalcoImg,
    alt: "Palco e juventude no Hallel",
    ratio: "4:3",
    objectPosition: "center 30%",
    href: "/hallel.html",
    avatars: [
      {
        image: hallelAvatar1Img,
        alt: "Abraço no acampamento Hallel",
        objectPosition: "center 25%",
      },
      {
        image: hallelAvatar2Img,
        alt: "Oração no Hallel",
        objectPosition: "center 20%",
      },
      {
        image: hallelAvatar3Img,
        alt: "Cruz erguida no Hallel",
        objectPosition: "center center",
      },
    ],
  },
  {
    id: "mission-caminho",
    badge: "Peregrinação",
    title: "Caminho de São José",
    description: "Peregrinação de fé e conversão.",
    image: caminhoCardImg,
    alt: "Peregrinação do Caminho de São José",
    ratio: "4:3",
    objectPosition: "center 30%",
    href: "/caminho.html",
  },
];

export const doubtsCard: EditorialCardData = {
  id: "home-duvidas",
  badge: "Atendimento",
  badgeVariant: "soft",
  title: "Está com dúvidas?",
  description: "Fale conosco agora mesmo.",
  theme: "yellow",
  cta: {
    label: "Contato",
    href: "/contato.html",
    variant: "dark",
    icon: "fa-solid fa-arrow-right",
  },
};

export const digitalIntroCard: EditorialCardData = {
  id: "home-continente-digital",
  badge: "EM TEMPO REAL",
  badgeVariant: "live",
  title: "O continente digital tem",
  highlight: "sede de Deus.",
  description:
    "A internet não é apenas uma ferramenta, é um território de missão. Através das telas, entramos em lares onde os pés não conseguem chegar.",
  theme: "dark",
  cta: {
    label: "Acessar Canal",
    href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
    external: true,
    variant: "outline-yellow",
    icon: "fa-brands fa-youtube",
    iconPosition: "left",
  },
};

export const backstageCard: MediaCardData = {
  id: "home-bastidores",
  badge: "Bastidores",
  title: "Levando a Palavra aos confins da rede.",
  description: "Bastidores das transmissões, reels e produções da missão.",
  image: liveBastidoresImg,
  alt: "Bastidores das transmissões ao vivo",
  ratio: "16:9",
  objectPosition: "center 20%",
  href: "https://www.facebook.com/missaoservosdoespiritosanto/reels/",
  external: true,
};

export const homeStats: StatItemData[] = [
  {
    value: "20",
    numericTarget: 20,
    suffix: "k+",
    label: "Almas Alcançadas",
  },
  {
    value: "10",
    numericTarget: 10,
    suffix: "M+",
    label: "Visualizações",
  },
  {
    value: "5",
    numericTarget: 5,
    suffix: "+",
    label: "Países Conectados",
  },
];

export const liveCards: MediaCardData[] = [
  {
    id: "live-bom-dia",
    badge: "Toda Terça",
    title: "Bom dia com São José",
    image: liveBomDiaImg,
    alt: "Live de Oração Bom dia com São José",
    ratio: "16:9",
    objectPosition: "center center",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
    external: true,
  },
  {
    id: "live-terco",
    badge: "Aos Sábados",
    title: "Terço das Famílias",
    image: liveTercoImg,
    alt: "Transmissão do Terço das Famílias",
    ratio: "16:9",
    objectPosition: "center center",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
    external: true,
  },
  {
    id: "live-aniversario",
    badge: "Lives especiais",
    title: "XIII Aniversário",
    image: liveEspecialImg,
    alt: "Live Especial XIII Aniversário da Missão Servos",
    ratio: "16:9",
    objectPosition: "center center",
    href: "https://www.youtube.com/watch?v=bMxbhSoSlBM",
    external: true,
  },
];

export const sustenteCard: EditorialCardData = {
  id: "home-sustente",
  badge: "Sustente a Obra",
  badgeVariant: "soft",
  title: "Ajude a levar almas para o céu.",
  description:
    "Sua generosidade é o que nos permite continuar evangelizando. Torne-se um benfeitor e faça parte dos frutos desta missão.",
  theme: "yellow",
  cta: {
    label: "Quero ser um Benfeitor",
    href: "/socio.html",
    variant: "dark",
    icon: "fa-solid fa-arrow-right",
  },
};

export const papalQuote = {
  opening:
    '"É a salvação dos homens que está em causa; é a beleza da Revelação que ela representa...',
  middle:
    "Ela é capaz, por si mesma, de suscitar a fé, uma fé que se apoia na potência de Deus.",
  highlight: "Enfim, ela é a Verdade.",
  closing:
    'Por isso, bem merece que o apóstolo lhe consagre todo o seu tempo, todas as suas energias e lhe sacrifique, se for necessário, a sua própria vida."',
  cite: "— Evangelii Nuntiandi, 5",
};
