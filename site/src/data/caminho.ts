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
  imageObjectPosition: "center 86%",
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
    title: "A Partida",
    text: "Tudo começa na Chácara São José. É o momento de deixar o conforto para trás. Entregamos nossas malas e ficamos apenas com o essencial, confiando que a Providência nos guiará.",
    align: "left",
    image: capPartidaImg,
    alt: "Peregrino iniciando o Caminho de São José",
    objectPosition: "center 38%",
  },
  {
    id: "trajeto",
    title: "O Trajeto",
    text: "Não é apenas andar. É rezar com os pés. O silêncio é obrigatório para ouvirmos a voz de Deus. A cada passo no asfalto ou na terra, entregamos nossas intenções amarradas no cajado.",
    align: "right",
    image: capTrajetoImg,
    alt: "Crucifixo na mão durante a caminhada",
    objectPosition: "center 35%",
  },
  {
    id: "graca",
    title: "A Graça",
    text: "A chegada no Vale de Nossa Senhora Mãe da Divina Providência é o ápice. O cansaço físico dá lugar a uma alegria sobrenatural. É a vitória do espírito sobre a carne.",
    align: "left",
    image: capGracaImg,
    alt: "Chegada e celebração no Vale",
    objectPosition: "center 28%",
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
  row: "top" | "bottom";
  orientation: "landscape" | "portrait";
}

export const caminhoAlbum: AlbumPhoto[] = [
  {
    id: "album-3",
    image: album03Img,
    alt: "Abraço entre peregrinos no Caminho de São José",
    row: "top",
    orientation: "landscape",
  },
  {
    id: "album-2",
    image: album02Img,
    alt: "Cajados com fitas e intenções no Caminho",
    row: "top",
    orientation: "portrait",
  },
  {
    id: "album-4",
    image: album04Img,
    alt: "Peregrinos sorrindo com cajado na estrada",
    row: "top",
    orientation: "portrait",
  },
  {
    id: "album-1",
    image: album01Img,
    alt: "Peregrinos reunidos durante pregação no Caminho",
    row: "bottom",
    orientation: "portrait",
  },
  {
    id: "album-6",
    image: album06Img,
    alt: "Religiosos celebrando durante o Caminho de São José",
    row: "bottom",
    orientation: "portrait",
  },
  {
    id: "album-5",
    image: album05Img,
    alt: "Peregrino carregando a cruz na caminhada",
    row: "bottom",
    orientation: "landscape",
  },
];

export const CAMINHO_WHATSAPP_URL =
  "https://wa.me/5565992237716?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20Caminho%20de%20S%C3%A3o%20Jos%C3%A9.";

export const caminhoCta = {
  title: "Quer viver o Caminho de São José?",
  description:
    "Fale com nossa equipe para saber sobre as próximas edições, datas e orientações.",
  buttonLabel: "Saiba mais",
  href: CAMINHO_WHATSAPP_URL,
};
