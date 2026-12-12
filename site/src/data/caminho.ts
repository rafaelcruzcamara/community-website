import heroEstradaImg from "../assets/images/caminho/hero-estrada.webp";
import capPartidaImg from "../assets/images/caminho/cap-01-partida.webp";
import capTrajetoImg from "../assets/images/caminho/cap-02-trajeto.webp";
import capGracaImg from "../assets/images/caminho/cap-03-graca.jpg";
import album01Img from "../assets/images/caminho/album-01.jpg";
import album02Img from "../assets/images/caminho/album-02.jpg";
import album03Img from "../assets/images/caminho/album-03.jpg";
import album04Img from "../assets/images/caminho/album-04.jpg";
import album05Img from "../assets/images/caminho/album-05.jpg";
import album06Img from "../assets/images/caminho/album-06.jpg";

import type {
  ManagedImageSource,
  StatItemData,
  StoryChapterData,
} from "../types/content";

export const caminhoHero = {
  label: "Retiro Itinerante",
  titleLine1: "Caminho de",
  titleStroke: "São José",
  image: heroEstradaImg,
  imageAlt: "Estrada do Caminho de São José",
};

export const caminhoStats: StatItemData[] = [
  {
    value: "56",
    numericTarget: 56,
    label: "Quilômetros",
    description: "De silêncio e superação física.",
  },
  {
    value: "3",
    numericTarget: 3,
    label: "Dias",
    description: "De encontro profundo com Deus.",
  },
];

export const caminhoChapters: StoryChapterData[] = [
  {
    id: "partida",
    number: "01",
    title: "A Partida",
    text: "Tudo começa na Chácara São José. É o momento de deixar o conforto para trás. Entregamos nossas malas e ficamos apenas com o essencial, confiando que a Providência nos guiará.",
    align: "left",
    image: capPartidaImg,
    alt: "Peregrino iniciando o Caminho de São José",
  },
  {
    id: "trajeto",
    number: "02",
    title: "O Trajeto",
    text: "Não é apenas andar. É rezar com os pés. O silêncio é obrigatório para ouvirmos a voz de Deus. A cada passo no asfalto ou na terra, entregamos nossas intenções amarradas no cajado.",
    align: "right",
    image: capTrajetoImg,
    alt: "Crucifixo na mão durante a caminhada",
  },
  {
    id: "graca",
    number: "03",
    title: "A Graça",
    text: "A chegada no Vale de Nossa Senhora Mãe da Divina Providência é o ápice. O cansaço físico dá lugar a uma alegria sobrenatural. É a vitória do espírito sobre a carne.",
    align: "left",
    image: capGracaImg,
    alt: "Chegada e celebração no Vale",
  },
];

export const caminhoQuote = {
  text: '"Vi claramente que este pai e senhor meu me tirou com maior bem do que eu lhe sabia pedir."',
  author: "— Santa Teresa D'Ávila",
};

export interface AlbumPhoto {
  id: string;
  image: ManagedImageSource;
  alt: string;
}

export const caminhoAlbum: AlbumPhoto[] = [
  { id: "album-1", image: album01Img, alt: "Peregrinos no Caminho" },
  { id: "album-2", image: album02Img, alt: "Peregrino em oração" },
  { id: "album-3", image: album03Img, alt: "Grupo do Caminho de São José" },
  { id: "album-4", image: album04Img, alt: "Cruz levada na caminhada" },
  { id: "album-5", image: album05Img, alt: "Fogueira noturna no retiro" },
  {
    id: "album-6",
    image: album06Img,
    alt: "Estrada percorrida pelos peregrinos",
  },
];
