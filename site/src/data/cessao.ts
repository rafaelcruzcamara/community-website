import saoJose2Img from "../assets/images/chacara/sao-jose-2.jpg";
import capelaInteriorImg from "../assets/images/chacara/capela-interior.webp";
import igrejaLado2Img from "../assets/images/chacara/igreja-lado-2.jpg";
import nossaSenhoraImg from "../assets/images/chacara/nossa-senhora.jpg";
import saoJoseGrandeImg from "../assets/images/chacara/sao-jose-grande.jpg";
import quadroImg from "../assets/images/chacara/quadro.jpg";
import estradaEntradaImg from "../assets/images/chacara/estrada-entrada.jpg";
import frenteBosqueImg from "../assets/images/chacara/frente-bosque.jpg";
import pracaEmPeImg from "../assets/images/chacara/praca-em-pe.jpg";
import barracaoDentroImg from "../assets/images/chacara/barracao-dentro.jpg";
import barracaoForaImg from "../assets/images/chacara/barracao-fora.jpg";
import quarto1Img from "../assets/images/chacara/quarto-1.jpg";
import banheiroImg from "../assets/images/chacara/banheiro.jpg";
import piaBanheiroImg from "../assets/images/chacara/pia-banheiro.jpg";
import quarto2Img from "../assets/images/chacara/quarto-2.jpeg";
import quarto3Img from "../assets/images/chacara/quarto-3.jpeg";
import refeitorioImg from "../assets/images/chacara/refeitorio.jpeg";
import lanchoneteImg from "../assets/images/chacara/lanchonete.jpg";
import auditorioImg from "../assets/images/chacara/auditorio.jpg";

import { siteConfig } from "./site";
import type {
  BannerCtaData,
  FaqItemData,
  GalleryCategory,
  GalleryMediaItem,
} from "../types/content";

export const cessaoHero = {
  badge: "Locação para Retiros",
  titleLine1: "Faça o seu retiro",
  titleLine2: "na missão.",
  quote: '"O fruto do amor é o serviço, que é a evangelização em ação."',
  cite: "— Santa Teresa de Calcutá",
  image: saoJose2Img,
  imageAlt: "Visão Geral da Chácara São José",
};

export const cessaoStructure = {
  badge: "A Estrutura",
  titleLine1: "Tudo o que o seu",
  titleLine2: "retiro precisa.",
  description:
    "Nossa chácara em Nossa Senhora do Livramento foi pensada para acolher com conforto e praticidade. Dispomos de refeitório, capela com Santíssimo e auditório para pregações, além de espaços para dinâmicas.",
  features: [
    { icon: "fa-solid fa-bed", label: "Alojamentos com beliches" },
    { icon: "fa-solid fa-utensils", label: "Cozinha" },
    { icon: "fa-solid fa-tree", label: "Ampla área para dinâmicas" },
    { icon: "fa-solid fa-cross", label: "Capela com Santíssimo" },
  ],
  ctaLabel: "Consultar Valores",
  ctaHref: siteConfig.contact.whatsappUrl,
  image: capelaInteriorImg,
  imageAlt: "Interior da Capela",
};

export const cessaoGalleryHeader = {
  kicker: "Catálogo",
  title: "Conheça cada detalhe.",
};

export const cessaoGalleryFilters: { id: GalleryCategory; label: string }[] = [
  { id: "all", label: "Todas as Fotos" },
  { id: "refeitorio", label: "Cozinha e Refeitório" },
  { id: "externa", label: "Espaços" },
  { id: "capela", label: "Capela" },
  { id: "alojamento", label: "Alojamentos e Banheiros" },
];

export const cessaoGalleryItems: GalleryMediaItem[] = [
  {
    id: "capela-lado",
    type: "image",
    category: "capela",
    image: igrejaLado2Img,
    alt: "Igreja Lado",
    label: "Nossa Capela",
  },
  {
    id: "nossa-senhora",
    type: "image",
    category: "capela",
    image: nossaSenhoraImg,
    alt: "Nossa Senhora",
    label: "Nossa Senhora",
  },
  {
    id: "video-igreja",
    type: "video",
    category: "capela",
    src: "/media/videos/chacara-igreja.mp4",
    label: "A Igreja",
  },
  {
    id: "sao-jose",
    type: "image",
    category: "externa",
    image: saoJoseGrandeImg,
    alt: "São José",
    label: "São José",
  },
  {
    id: "quadro",
    type: "image",
    category: "capela",
    image: quadroImg,
    alt: "Quadro",
    label: "Detalhes com Amor",
  },
  {
    id: "estrada-acesso",
    type: "image",
    category: "externa",
    image: estradaEntradaImg,
    alt: "Estrada de Entrada",
    label: "Estrada de Acesso",
  },
  {
    id: "video-entrada",
    type: "video",
    category: "externa",
    src: "/media/videos/chacara-entrada-principal.mp4",
    label: "Entrada Principal",
  },
  {
    id: "video-bosque",
    type: "video",
    category: "externa",
    src: "/media/videos/chacara-bosque-baixo.mp4",
    label: "Passeio pelo Bosque",
  },
  {
    id: "frente-bosque",
    type: "image",
    category: "externa",
    image: frenteBosqueImg,
    alt: "Frente do Bosque",
    label: "Área para camping",
  },
  {
    id: "praca-biblia",
    type: "image",
    category: "externa",
    image: pracaEmPeImg,
    alt: "Praça da Bíblia",
    label: "Praça da Bíblia",
  },
  {
    id: "video-barracao",
    type: "video",
    category: "externa",
    src: "/media/videos/chacara-barracao.mp4",
    label: "Refeitório e Quadra",
  },
  {
    id: "barracao-dentro",
    type: "image",
    category: "externa",
    image: barracaoDentroImg,
    alt: "Interior do Barracão",
    label: "Barracão Principal",
  },
  {
    id: "barracao-fora",
    type: "image",
    category: "externa",
    image: barracaoForaImg,
    alt: "Fora do Barracão",
    label: "Área Externa do Barracão",
  },
  {
    id: "quarto-1",
    type: "image",
    category: "alojamento",
    image: quarto1Img,
    alt: "Quarto",
    label: "Alojamento Coletivo",
  },
  {
    id: "banheiro",
    type: "image",
    category: "alojamento",
    image: banheiroImg,
    alt: "Banheiros",
    label: "Banheiros",
  },
  {
    id: "pia-banheiro",
    type: "image",
    category: "alojamento",
    image: piaBanheiroImg,
    alt: "Pia do Banheiro",
    label: "Pias Independentes",
  },
  {
    id: "quarto-2",
    type: "image",
    category: "alojamento",
    image: quarto2Img,
    alt: "Alojamento coletivo com beliches",
    label: "Alojamento Coletivo",
  },
  {
    id: "quarto-3",
    type: "image",
    category: "alojamento",
    image: quarto3Img,
    alt: "Outro alojamento coletivo da chácara",
    label: "Alojamento Coletivo",
  },
  {
    id: "refeitorio",
    type: "image",
    category: "refeitorio",
    image: refeitorioImg,
    alt: "Refeitório",
    label: "Nosso Refeitório",
  },
  {
    id: "video-cozinha",
    type: "video",
    category: "refeitorio",
    src: "/media/videos/chacara-cozinha.mp4",
    label: "Nossa Cozinha",
  },
  {
    id: "lanchonete",
    type: "image",
    category: "refeitorio",
    image: lanchoneteImg,
    alt: "Lanchonete",
    label: "Área da Lanchonete",
  },
  {
    id: "video-auditorio",
    type: "video",
    category: "externa",
    src: "/media/videos/chacara-auditorio.mp4",
    label: "Auditório",
  },
  {
    id: "auditorio",
    type: "image",
    category: "externa",
    image: auditorioImg,
    alt: "Auditório para formações",
    label: "Auditório para Formações",
  },
  {
    id: "video-capela-bosque",
    type: "video",
    category: "capela",
    src: "/media/videos/chacara-capela-bosque.mp4",
    label: "Capela no Bosque",
  },
];

export const cessaoFaq: FaqItemData[] = [
  {
    id: "capacidade",
    question: "Qual a capacidade máxima de hospedagem?",
    answerHtml:
      "A chácara possui alojamentos equipados com beliches que comportam até <strong>80</strong> pessoas confortavelmente instaladas.",
  },
  {
    id: "alimentacao",
    question: "A alimentação está inclusa no valor?",
    answerHtml:
      "Disponibilizamos toda a estrutura da cozinha (fogões, panelas grandes, freezers) e o refeitório. Os insumos e a preparação das refeições podem ficar por conta nossa.",
  },
  {
    id: "passar-dia",
    question: "É possível alugar apenas para passar o dia?",
    answerHtml:
      "Sim! Nossa estrutura também atende encontros de um único dia sem pernoite. <br /> Consulte nossos missionários para verificar os valores diferenciados.",
  },
];

export const cessaoLocationCta: BannerCtaData = {
  id: "cessao-reservas",
  badge: "Localização e Reservas",
  title: "Entre em contato",
  highlight: "com a Missão.",
  description: "",
  image: estradaEntradaImg,
  alt: "Estrada de acesso à Chácara São José",
  cta: {
    label: "Agendar Data",
    href: siteConfig.contact.whatsappUrl,
    external: true,
    variant: "yellow",
    icon: "fa-brands fa-whatsapp",
  },
  secondaryCta: {
    label: "Ver no Mapa",
    href: siteConfig.contact.mapsUrl,
    external: true,
    variant: "outline-white",
    icon: "fa-solid fa-location-arrow",
  },
};

export const cessaoLocationBox = {
  title: siteConfig.contact.addressTitle,
  line1: siteConfig.contact.addressCity,
  line2: "Estrada de fácil acesso para ônibus e vans.",
};
