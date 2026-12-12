import heroMissionariosImg from "../assets/images/sobre/hero-missionarios.png";
import comunidadeVidaImg from "../assets/images/sobre/comunidade-vida.png";
import terceiroEloImg from "../assets/images/sobre/terceiro-elo.png";
import amigosComunidadeImg from "../assets/images/sobre/amigos-comunidade.jpg";
import vocacionalBannerImg from "../assets/images/sobre/vocacional-banner.png";

import type {
  BannerCtaData,
  MembershipCardData,
  StatItemData,
  VocationalStepData,
} from "../types/content";

export const sobreHero = {
  kicker: "Nossa Essência",
  descriptionLines: [
    "Sede em Nossa Senhora do Livramento - MT.",
    "Na oração, na vida fraterna e na missionariedade, buscamos a conversão do coração.",
  ],
  image: heroMissionariosImg,
  imageAlt: "Missionários da Missão Servos",
  stats: [
    { value: "15", label: "Anos" },
    { value: "MT", label: "Sede" },
    { value: "50+", label: "Missionários" },
  ] satisfies StatItemData[],
};

export const sobreMosaic = {
  carisma: {
    label: "Carisma",
    headline:
      "Anunciar o Evangelho com Alegria para que Cristo seja tudo em todos.",
  },
  missao: {
    label: "Missão",
    text: "Buscar a transformação integral da pessoa humana a partir do Batismo no Espírito Santo.",
  },
  profecia:
    "“Preparai vossas mochilas, levantai vossos acampamentos, tomai meu estandarte em vossas mãos e ide para onde Eu vos mostrar, coisas impossíveis lhe serão apresentadas, não tenhais medo, Eu irei à vossa frente.”",
};

export const sobreVideo = {
  embedUrl:
    "https://www.youtube-nocookie.com/embed/bIb8OMp-otQ?rel=0&modestbranding=1",
  title: "Vídeo Institucional Missão Servos",
};

export const vocationalHeader = {
  title: "Caminho Vocacional",
  subtitle: "Como fazer parte desta obra de Deus?",
};

export const vocationalSteps: VocationalStepData[] = [
  {
    number: "01",
    title: "O Chamado",
    description:
      "Tudo começa com uma inquietação no coração. Participar dos grupos de oração e retiros é o primeiro passo para conhecer o carisma.",
  },
  {
    number: "02",
    title: "Vocacional",
    description:
      "Um tempo de discernimento acompanhado. Encontros mensais para ouvir a Deus e entender se este é o seu lugar.",
  },
  {
    number: "03",
    title: "Discipulado",
    description:
      "Aprofundamento na vida comunitária, formação humana e espiritual, preparando-se para a consagração.",
  },
];

export const membershipsHeader = {
  kicker: "Nossas Formas de Vida",
  title: "Pertenças",
};

export const membershipCards: MembershipCardData[] = [
  {
    id: "comunidade-vida",
    badge: "Entrega Total",
    title: "Comunidade de Vida",
    subtitle: "Deixam tudo para anunciar o Tudo.",
    paragraphs: [
      "São consagrados que, chamados por Deus, deixam suas casas, trabalhos e planos pessoais para viverem exclusivamente da Providência Divina na Casa de Missão.",
      "Dedicam 24 horas do seu dia à evangelização, à oração comunitária e ao serviço aos irmãos, sendo o rosto visível do Carisma em tempo integral.",
    ],
    theme: "dark",
    image: comunidadeVidaImg,
    alt: "Consagrados da Comunidade de Vida",
  },
  {
    id: "terceiro-elo",
    badge: "Espiritualidade Partilhada",
    title: "3º Elo",
    subtitle: "No mundo, mas não do mundo.",
    paragraphs: [
      "São homens e mulheres, jovens e casais que, sem deixar suas famílias ou trabalhos seculares, bebem da espiritualidade da Comunidade.",
      "Têm o compromisso de viver o Carisma em seus lares e ambientes profissionais, sendo fermento na massa e levando o anúncio a lugares onde a vida consagrada não chega.",
    ],
    theme: "light",
    image: terceiroEloImg,
    alt: "Membros do Terceiro Elo",
  },
  {
    id: "amigos-comunidade",
    badge: "Providência Divina",
    title: "Amigos da Comunidade",
    subtitle: "Braços que sustentam a missão.",
    paragraphs: [
      "São amigos que caminham juntamente com a comunidade, contribuindo com o tempo, financeiramente ou através do trabalho em missões específicas ou no cotidiano.",
      "São anjos enviados por Deus e, muitas vezes, as próprias mãos da Providência que chegam para tornar a obra possível.",
    ],
    theme: "dark",
    image: amigosComunidadeImg,
    alt: "Amigos da Comunidade",
  },
];

export const vocacionalBanner: BannerCtaData = {
  id: "sobre-vocacional-cta",
  badge: "Vocacional",
  title: "ONDE DEUS",
  highlight: "TE QUER?",
  description:
    "Não tenha medo de dar o seu Sim. A felicidade que você procura está na vontade de Deus.",
  image: vocacionalBannerImg,
  alt: "Chamado Vocacional",
  cta: {
    label: "Quero Discernir meu Chamado",
    href: "/contato.html",
    variant: "yellow",
    icon: "fa-solid fa-arrow-right",
  },
};
