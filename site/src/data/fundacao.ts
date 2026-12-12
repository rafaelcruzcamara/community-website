import robsonImg from "../assets/images/fundacao/robson-mialho.png";
import iranyImg from "../assets/images/fundacao/irany-cruz.png";
import donaCilaImg from "../assets/images/fundacao/dona-cila.png";
import type { FounderCardData } from "../types/content";

export const fundacaoHeader = {
  kicker: "Nossa Origem",
  title: "A Fundação",
};

export const fundacaoStory = {
  leadPrefix: "A Missão",
  leadRest:
    "nasceu de um “sim” improvável. Um pequeno vaso que parecia não comportar tamanha graça, mas que se deixou moldar pelo Oleiro.",
  secondParagraph:
    "Tudo começou com reuniões simples, orações em casas e um ardor que não cabia no peito. O Carisma foi se desenhando não em papéis, mas na vida ofertada daqueles que acreditaram primeiro. Não é obra humana, mas um sonho de Deus que atravessa gerações.",
};

export const founders: FounderCardData[] = [
  {
    id: "robson-mialho",
    role: "Fundador",
    name: "Robson Mialho",
    quote: "“Um pequeno vaso que parece não comportar tamanha graça.”",
    theme: "yellow",
    image: robsonImg,
    alt: "Robson Mialho",
  },
  {
    id: "irany-cruz",
    role: "Cofundadora",
    name: "Irany Cruz",
    quote: "“Ajuda adequada nos momentos de decisão. O sim materno.”",
    theme: "white",
    image: iranyImg,
    alt: "Irany Cruz",
  },
  {
    id: "dona-cila",
    role: "Cofundadora",
    name: "Dona Cila",
    quote: "“O silêncio da intercessão de uma mulher doada a Deus.”",
    theme: "black",
    image: donaCilaImg,
    alt: "Dona Cila",
  },
];
