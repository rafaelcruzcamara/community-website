import bannerPrincipalImg from "../assets/images/home/banner-principal.png";
import postPentImg from "../assets/images/home/post-pent.jpg";
import hallelPosterImg from "../assets/images/hallel/hallel-2026-poster.png";
import caminhoRefBgImg from "../assets/images/home/caminho-ref-bg.jpg";
import caminhoDestaqueImg from "../assets/images/home/caminho-destaque.jpg";
import caminhoTrajetoImg from "../assets/images/caminho/cap-02-trajeto.webp";
import caminhoAlbum04Img from "../assets/images/caminho/album-04.jpg";
import vidaMissaoImg from "../assets/images/home/vida-missao.jpg";
import missionariosVeteranosImg from "../assets/images/home/missionarios-veteranos.jpg";
import grupoOracaoImg from "../assets/images/home/grupo-oracao.jpg";
import fogueiraHallelImg from "../assets/images/home/fogueirahallel.png";
import caminhoCardImg from "../assets/images/home/caminho-card.jpg";
import liveBastidoresImg from "../assets/images/home/live-bastidores.jpg";
import liveBomDiaImg from "../assets/images/home/live-bom-dia.jpg";
import liveTercoImg from "../assets/images/home/live-terco.jpg";
import liveEspecialImg from "../assets/images/home/live-especial.jpg";
import benfeitorMissaoImg from "../assets/images/socio/missao-04.jpg";

/* Artes de propaganda centralizadas na pasta src/assets/images/ads/ */
import adLeaderboardRetirosImg from "../assets/images/home/retiro locação.png";
import adPortraitSemanaJovemImg from "../assets/images/ads/SaveClip.App_918687833_18102957149543330_2065615290319176579_n.jpg";
import adFrentesHallelImg from "../assets/images/ads/duplo-hallel-900x400.jpg";
import adClosingVidaFraternaImg from "../assets/images/home/vdafraterna.png";
import vidaBannerImg from "../assets/images/home/vidabanner.png";
import terceiroEloBannerImg from "../assets/images/home/3elobanner.png";

import { membershipCards } from "./sobre";

import type {
  AdminAdSlotData,
  CarouselSlideData,
  JournalArticleData,
  LiveVideoCardData,
  NewsBulletData,
  ScheduleItemData,
  ShowcaseCardData,
  StatItemData,
} from "../types/content";

/** Dobra 1 — Carrossel Principal no topo */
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

/** Dobra 2 — Viva a Missão Servos (todos os cards no padrão limpo da referência) */
export const heroCaminhoCard: ShowcaseCardData = {
  id: "hero-caminho",
  title: "CAMINHO DE SÃO JOSÉ",
  subtitle: "RETIRO",
  image: caminhoRefBgImg,
  alt: "Peregrinos em momento de abraço no Caminho de São José",
  objectPosition: "center 24%",
  slides: [
    {
      image: caminhoRefBgImg,
      alt: "Peregrinos em momento de abraço no Caminho de São José",
      objectPosition: "center 24%",
    },
    {
      image: caminhoDestaqueImg,
      alt: "Caminhada dos peregrinos rumo ao Vale de São José",
      objectPosition: "center 26%",
    },
    {
      image: caminhoTrajetoImg,
      alt: "Estrada e oração ao longo do trajeto do Caminho de São José",
      objectPosition: "center 30%",
    },
    {
      image: caminhoAlbum04Img,
      alt: "Peregrinos reunidos em momento de fé no Caminho de São José",
      objectPosition: "center 28%",
    },
  ],
  href: "/caminho.html",
  ariaLabel: "Ir para Caminho de São José — Retiro",
};

export const heroStackedCards: ShowcaseCardData[] = [
  {
    id: "hero-vida-missao",
    title: "COMO É A VIDA NA MISSÃO?",
    subtitle: "DIA A DIA",
    image: vidaMissaoImg,
    alt: "Dia a dia dos missionários na casa de missão",
    objectPosition: "center 20%",
    href: "https://www.instagram.com/stories/highlights/17958444134217497/",
    external: true,
    ariaLabel: "Como é a vida na missão? — Dia a dia",
  },
  {
    id: "hero-missionarios",
    title: "CONHEÇA OS MISSIONÁRIOS",
    subtitle: "QUEM SOMOS?",
    image: missionariosVeteranosImg,
    alt: "Missionários da Missão Servos do Espírito Santo",
    objectPosition: "center 22%",
    href: "https://www.instagram.com/p/DSNX-UqgKSB/",
    external: true,
    ariaLabel: "Conheça os missionários — Quem Somos?",
  },
];

/**
 * Espaços de propaganda / campanha do Admin (pasta src/assets/images/ads/).
 * 100% imagem limpa no formato exato + link.
 */
export const retirosLeaderboardAd: AdminAdSlotData = {
  id: "ad-leaderboard-retiros",
  format: "leaderboard",
  image: adLeaderboardRetirosImg,
  alt: "Chácara São José — Faça o seu retiro conosco",
  ariaLabel: "Conhecer a Chácara São José para retiros",
  href: "/cessao.html",
  objectPosition: "center center",
};

export const sidebarPortraitAd: AdminAdSlotData = {
  id: "ad-portrait-semana-jovem",
  format: "portrait",
  image: adPortraitSemanaJovemImg,
  alt: "Semana Jovem — Comunidade Missão Servos do Espírito Santo",
  ariaLabel: "Ver agenda da Semana Jovem e próximos eventos",
  href: "/eventos.html",
  objectPosition: "center center",
};

export const frentesBannerAd: AdminAdSlotData = {
  id: "ad-frentes-hallel",
  format: "leaderboard",
  image: adFrentesHallelImg,
  alt: "Acampamento Hallel — Missão Servos",
  ariaLabel: "Acessar página do Acampamento Hallel",
  href: "/hallel.html",
  objectPosition: "center center",
};

export const closingBannerAd: AdminAdSlotData = {
  id: "ad-closing-www",
  format: "leaderboard",
  image: adClosingVidaFraternaImg,
  alt: "Vida Fraterna — Comunidade Missão Servos do Espírito Santo",
  ariaLabel: "Conheça a Missão Servos e seja um benfeitor",
  href: "/socio.html",
  objectPosition: "center center",
};

/** Caderno Editorial — Matéria principal + 2 reportagens planas */
export const journalLeadArticle: JournalArticleData = {
  id: "journal-aonde-mandar",
  title: "Aonde mandar eu irei: evangelização no dia a dia da missão",
  summary:
    "Os grupos de oração, retiros, visitas às casas e projetos com crianças e adultos nascem do mandato do Evangelho e seguem abertos a quem busca acolhida.",
  image: grupoOracaoImg,
  alt: "Grupo de oração da Missão Servos",
  objectPosition: "center 25%",
  href: "https://www.instagram.com/s/aGlnaGxpZ2h0OjE4MzU1ODQyNDQyMDIwNDUy?story_media_id=3785252547443355528&igsh=MW1pZ2JmYWdzNGd5dg%3D%3D",
  external: true,
};

export const journalArticles: JournalArticleData[] = [
  {
    id: "journal-hallel",
    title: "Hallel: juventude em encontro vivo com Deus",
    meta: "Acampamento jovem",
    image: fogueiraHallelImg,
    alt: "Fogueira e juventude reunida no Hallel",
    objectPosition: "center 35%",
    href: "/hallel.html",
  },
  {
    id: "journal-caminho",
    title: "Caminho de São José: três dias de peregrinação",
    meta: "Retiro itinerante",
    image: caminhoCardImg,
    alt: "Peregrinação do Caminho de São José",
    objectPosition: "center 30%",
    href: "/caminho.html",
  },
];

/** Boletim minimalista (1 linha limpa, sem quebra de texto) */
export const missionBulletinItems: NewsBulletData[] = [
  {
    id: "boletim-hallel",
    title: "Acampamento Hallel",
    tag: "Juventude",
    href: "/hallel.html",
  },
  {
    id: "boletim-chacara",
    title: "Chácara São José",
    tag: "Retiros",
    href: "/cessao.html",
  },
  {
    id: "boletim-vocacional",
    title: "Carisma e vocação",
    tag: "A Missão",
    href: "/sobre.html",
  },
  {
    id: "boletim-agenda",
    title: "Agenda de eventos",
    tag: "Agenda",
    href: "/eventos.html",
  },
];

/** Programação semanal e canais da Casa (substitui Voz da Missão) */
export const weeklyScheduleItems: ScheduleItemData[] = [
  {
    id: "sched-bom-dia",
    when: "",
    title: "Bom dia com São José",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
    external: true,
  },
  {
    id: "sched-terco",
    when: "",
    title: "Terço das Famílias",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
    external: true,
  },
  {
    id: "sched-grupo",
    when: "",
    title: "Grupo de Oração",
    href: "https://www.instagram.com/s/aGlnaGxpZ2h0OjE4MzU1ODQyNDQyMDIwNDUy?story_media_id=3785252547443355528&igsh=MW1pZ2JmYWdzNGd5dg%3D%3D",
    external: true,
  },
];

/** Continente Digital e Lives — mesmo padrão editorial plano de Nossas Frentes */
export const digitalLeadArticle: JournalArticleData = {
  id: "journal-continente-digital",
  title: "O continente digital tem sede de Deus.",
  summary:
    "Através das telas, entramos em lares onde os pés não conseguem chegar — levando oração diária, formação e a presença da comunidade a famílias inteiras.",
  image: liveBastidoresImg,
  alt: "Bastidores das transmissões ao vivo da Missão Servos",
  objectPosition: "center 20%",
  href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
  external: true,
};

export const digitalStats: StatItemData[] = [
  {
    value: "20",
    numericTarget: 20,
    suffix: "k+",
    label: "Almas alcançadas",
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
    label: "Países",
  },
];

export const digitalChannels = {
  youtubeHref: "https://www.youtube.com/c/missaoservosdoespiritosanto",
  youtubeLabel: "Assistir no YouTube",
  facebookHref: "https://www.facebook.com/missaoservosdoespiritosanto/reels/",
  facebookLabel: "Bastidores no Facebook",
};

/** Carisma e Formas de Vida — 3 pertenças no padrão visual dos cards de referência */
const charismBannerOverrides: Record<
  string,
  { image: typeof vidaBannerImg; objectPosition: string }
> = {
  "comunidade-vida": { image: vidaBannerImg, objectPosition: "center 22%" },
  "terceiro-elo": { image: terceiroEloBannerImg, objectPosition: "center 20%" },
};

export const charismCards: ShowcaseCardData[] = membershipCards.map((item) => {
  const override = charismBannerOverrides[item.id];
  return {
    id: `charism-${item.id}`,
    title: item.title.toUpperCase(),
    subtitle: item.badge.toUpperCase(),
    image: override?.image ?? item.image,
    alt: item.alt,
    objectPosition: override?.objectPosition ?? "center 22%",
    href: "/sobre.html",
    ariaLabel: `${item.title} — ${item.badge}`,
  };
});

export const liveCards: LiveVideoCardData[] = [
  {
    id: "live-bom-dia",
    title: "Bom dia com São José",
    meta: "Live de oração matinal",
    image: liveBomDiaImg,
    alt: "Live de Oração Bom dia com São José",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
    external: true,
  },
  {
    id: "live-terco",
    title: "Terço das Famílias",
    meta: "Aos sábados · 6h",
    image: liveTercoImg,
    alt: "Transmissão do Terço das Famílias",
    href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
    external: true,
  },
  {
    id: "live-aniversario",
    title: "XIII Aniversário",
    meta: "Transmissão especial",
    image: liveEspecialImg,
    alt: "Live Especial XIII Aniversário da Missão Servos",
    href: "https://www.youtube.com/watch?v=bMxbhSoSlBM",
    external: true,
  },
];

/** Benfeitor — Sustente a Obra (acima do banner da citação) */
export const sustenteStrip = {
  title: "Sustente a missão com sua generosidade.",
  text: "A missão se faz com os pés dos que partem, com a oração dos que ficam e com as mãos dos que contribuem.",
  note: "Contribuição mensal ou pontual via PIX, destinada à casa de missão e às frentes de evangelização.",
  image: benfeitorMissaoImg,
  imageAlt: "Missionárias em visita e acolhida com a imagem de São José",
  cta: {
    label: "Quero ser um Benfeitor",
    href: "/socio.html",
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
