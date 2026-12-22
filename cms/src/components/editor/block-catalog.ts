import type { MediaFolder, PageKey } from "@missao-servos/contracts";
import type { MediaAspectPreset } from "@/components/media/focal-point";

export interface PageMeta {
  pageKey: PageKey;
  label: string;
  description: string;
  defaultFolder: MediaFolder;
  blockLabels: Record<string, string>;
}

export const PAGE_CATALOG: Record<PageKey, PageMeta> = {
  site: {
    pageKey: "site",
    label: "Configurações Gerais",
    description: "Nome da Missão, contatos, redes sociais, menus e rodapé.",
    defaultFolder: "brand",
    blockLabels: {
      global: "Identidade e Contatos",
      navigation: "Menus e Rodapé",
    },
  },
  home: {
    pageKey: "home",
    label: "Página Inicial",
    description: "Carrossel, destaques, frentes, boletim, lives e citação.",
    defaultFolder: "home",
    blockLabels: {
      carousel: "Carrossel do Topo",
      hero_showcase: "Destaque da página inicial",
      frentes: "Grade de destaques",
      boletim: "Lista de notícias",
      programacao: "Programação e Casa",
      digital: "Conteúdo digital",
      lives: "Transmissões (Lives)",
      carisma: "Carisma e Formas de Vida",
      sustente: "Apoio à Missão",
      citacao: "Citação",
    },
  },
  sobre: {
    pageKey: "sobre",
    label: "Quem Somos",
    description: "Essência, profecia, vídeo, vocacional e pertenças.",
    defaultFolder: "sobre",
    blockLabels: {
      hero: "Abertura e Métricas",
      mosaico: "Carisma, Missão e Profecia",
      video: "Vídeo Institucional",
      vocacional: "Caminho Vocacional",
      pertencas: "Pertenças",
      cta: "Convite Final",
    },
  },
  fundacao: {
    pageKey: "fundacao",
    label: "Fundação e Fundadores",
    description: "História de origem, frase de abertura e fundadores.",
    defaultFolder: "fundacao",
    blockLabels: {
      abertura: "História e Abertura",
      fundadores: "Fundadores",
      cta: "Convite Final",
    },
  },
  caminho: {
    pageKey: "caminho",
    label: "Caminho de São José",
    description: "Abertura, números, capítulos, citação e álbum.",
    defaultFolder: "caminho",
    blockLabels: {
      hero: "Capa da Página",
      stats: "Números do Retiro",
      capitulos: "Capítulos da Caminhada",
      citacao: "Citação",
      album: "Álbum de Fotos",
      cta: "Convite Final",
    },
  },
  hallel: {
    pageKey: "hallel",
    label: "Hallel",
    description: "Banner, frases, galeria de fotos/vídeos e inscrições.",
    defaultFolder: "hallel",
    blockLabels: {
      hero: "Capa e Metadados",
      frases: "Frases de Abertura e Fecho",
      galeria: "Galeria (Fotos e Vídeos)",
      cta: "Convite e WhatsApp",
    },
  },
  cessao: {
    pageKey: "cessao",
    label: "Chácara e Retiros",
    description: "Estrutura da chácara, galeria e dúvidas frequentes.",
    defaultFolder: "chacara",
    blockLabels: {
      hero: "Capa da Página",
      estrutura: "Estrutura Completa",
      galeria: "Galeria de Espaços",
      faq: "Dúvidas Frequentes (FAQ)",
      cta: "Convite e Mapa",
    },
  },
  socio: {
    pageKey: "socio",
    label: "Ajude a Obra (Benfeitor)",
    description: "Cabeçalho, fotos dos frutos, PIX, pilares e formulário.",
    defaultFolder: "socio",
    blockLabels: {
      hero: "Abertura",
      frutos: "Fotos dos Frutos",
      pix: "Chave e QR Code PIX",
      pilares: "Pilares",
      formulario: "Textos do Formulário",
    },
  },
  contato: {
    pageKey: "contato",
    label: "Contato",
    description: "Canais de atendimento, acolhida e convite final.",
    defaultFolder: "contato",
    blockLabels: {
      hero: "Cabeçalho",
      canais: "Canais de Atendimento",
      boas_vindas: "Seção de Acolhida",
      cta: "Convite Final",
    },
  },
  eventos: {
    pageKey: "eventos",
    label: "Eventos (Cabeçalho)",
    description: "Título, subtítulo e mensagem quando não há eventos.",
    defaultFolder: "eventos",
    blockLabels: {
      header: "Cabeçalho e Estado Vazio",
    },
  },
};

export const FIELD_LABELS: Record<string, string> = {
  title: "Título",
  subtitle: "Subtítulo",
  description: "Descrição",
  summary: "Resumo",
  label: "Rótulo",
  alt: "Descrição da imagem (acessibilidade)",
  imageAlt: "Texto alternativo da imagem",
  bannerAlt: "Texto alternativo do banner",
  qrAlt: "Texto alternativo do QR Code",
  ariaLabel: "Descrição de acessibilidade",
  href: "Destino",
  external: "Abrir em nova aba",
  objectPosition: "Ponto focal",
  imageObjectPosition: "Ponto focal da imagem",
  image: "Imagem",
  bannerImage: "Imagem do banner",
  qrImage: "Imagem do QR Code",
  poster: "Imagem de capa do vídeo",
  src: "Endereço do arquivo",
  name: "Nome",
  shortName: "Nome curto",
  brandMark: "Assinatura",
  tagline: "Frase de identidade",
  motto: "Lema",
  defaultDescription: "Descrição padrão (SEO)",
  defaultOgImage: "Imagem de compartilhamento",
  favicon: "Ícone da aba (favicon)",
  contact: "Contatos",
  whatsappNumber: "Número do WhatsApp",
  whatsappUrl: "Link do WhatsApp",
  email: "E-mail",
  addressTitle: "Nome do local",
  addressCity: "Cidade / Estado",
  addressShortCity: "Cidade resumida",
  mapsUrl: "Link completo do mapa",
  mapsShortUrl: "Link curto do mapa",
  socialLinks: "Redes sociais",
  sectionTitle: "Título da seção",
  sectionLinkLabel: "Texto do link da seção",
  sectionLinkHref: "Destino do link da seção",
  mainCard: "Card principal",
  stackedCards: "Cards laterais (fixo: 2)",
  leadArticle: "Matéria principal",
  articles: "Reportagens (fixo: 2)",
  slides: "Slides",
  items: "Itens",
  cards: "Cards",
  stats: "Métricas",
  channels: "Canais digitais",
  youtubeHref: "Link do YouTube",
  youtubeLabel: "Rótulo do YouTube",
  facebookHref: "Link do Facebook",
  facebookLabel: "Rótulo do Facebook",
  meta: "Metadado curto",
  tag: "Categoria",
  when: "Dia / Horário",
  value: "Valor",
  numericTarget: "Número alvo",
  suffix: "Sufixo",
  text: "Texto",
  note: "Observação",
  cta: "Botão principal",
  secondaryCta: "Botão secundário",
  opening: "Abertura",
  middle: "Trecho intermediário",
  highlight: "Destaque em amarelo",
  closing: "Fechamento",
  cite: "Autoria",
  author: "Autoria",
  quote: "Citação",
  kicker: "Rótulo superior",
  descriptionLines: "Linhas de descrição",
  profeciaLabel: "Título da profecia",
  profecia: "Texto da profecia",
  embedUrl: "Link embed YouTube (youtube-nocookie)",
  steps: "Etapas vocacionais (fixo: 3)",
  number: "Número",
  badge: "Selo",
  paragraphs: "Parágrafos",
  theme: "Tema visual",
  role: "Papel",
  leadPrefix: "Prefixo de abertura",
  leadRest: "Continuação da abertura",
  secondParagraph: "Segundo parágrafo",
  statement: "Frase em destaque",
  statementCite: "Assinatura da frase",
  titleLine1: "Linha 1 do título",
  titleStroke: "Linha 2 do título (destaque)",
  align: "Alinhamento",
  row: "Linha do álbum",
  orientation: "Orientação",
  buttonLabel: "Texto do botão",
  metaTitle: "Título da aba (SEO)",
  metaDescription: "Descrição da página (SEO)",
  srTitle: "Título acessível",
  type: "Tipo",
  category: "Categoria",
  ctaLabel: "Texto do botão principal",
  ctaHref: "Destino do botão principal",
  secondaryCtaLabel: "Texto do botão secundário",
  secondaryCtaHref: "Destino do botão secundário",
  specs: "Destaques da estrutura (fixo: 4)",
  detail: "Detalhe",
  lead: "Texto introdutório",
  keyLabel: "Rótulo da chave",
  keyValue: "Chave PIX",
  beneficiary: "Favorecido",
  action: "Endereço de envio do formulário",
  nextUrl: "Página de retorno",
  subject: "Assunto do e-mail",
  disclaimer: "Aviso de privacidade",
  submitLabel: "Texto do botão de envio",
  lines: "Linhas de informação",
  icon: "Classe do ícone",
  actionLabel: "Texto do botão",
  kind: "Estilo do card",
  variant: "Cor do botão",
  actionIcon: "Ícone do botão",
  emptyMessage: "Mensagem quando vazio",
  emptyCtaLabel: "Texto do link quando vazio",
  emptyCtaHref: "Destino do link quando vazio",
  headerNavLeft: "Menu esquerdo",
  headerNavRight: "Menu direito",
  headerCta: "Botão do topo",
  footerColumns: "Colunas do rodapé (fixo: 3)",
  links: "Links",
  carisma: "Carisma",
  missao: "Missão",
  headline: "Frase principal",
  className: "Classe CSS",
  key: "Chave da página",
  keys: "Páginas ativas",
  id: "Identificador",
};

export const FIELD_MAX_LENGTHS: Record<string, number> = {
  title: 120,
  subtitle: 200,
  description: 500,
  summary: 360,
  label: 80,
  alt: 220,
  imageAlt: 220,
  bannerAlt: 220,
  qrAlt: 220,
  ariaLabel: 160,
  href: 500,
  tagline: 220,
  motto: 120,
  defaultDescription: 320,
  note: 260,
  text: 600,
  quote: 360,
  opening: 260,
  middle: 260,
  highlight: 120,
  closing: 320,
  cite: 120,
  author: 120,
  tag: 30,
  when: 40,
  meta: 60,
  buttonLabel: 60,
  emptyMessage: 240,
  emptyCtaLabel: 100,
  question: 200,
  profecia: 600,
};

export const FIXED_TUPLE_FIELDS = new Set<string>([
  "stackedCards",
  "articles",
  "stats",
  "steps",
  "specs",
  "footerColumns",
]);

export const FIXED_TUPLE_PATHS = new Set<string>([
  "home.lives.cards",
  "home.carisma.cards",
  "sobre.pertencas.cards",
  "fundacao.fundadores.items",
  "caminho.capitulos.items",
  "socio.pilares.items",
  "contato.canais.items",
]);

export const ENUM_OPTIONS: Record<string, string[]> = {
  theme: ["yellow", "white", "black", "dark", "light"],
  align: ["left", "right"],
  row: ["top", "middle", "bottom"],
  orientation: ["landscape", "portrait"],
  category: ["refeitorio", "externa", "capela", "alojamento"],
  kind: ["link-card", "location-card"],
  variant: [
    "yellow",
    "dark",
    "light",
    "outline",
    "outline-yellow",
    "outline-white",
    "ghost",
  ],
  iconPosition: ["left", "right"],
  type: ["image", "video", "link", "dropdown"],
  key: [
    "index",
    "fundacao",
    "caminho",
    "sobre",
    "eventos",
    "socio",
    "contato",
    "cessao",
    "hallel",
  ],
};

export const MULTILINE_FIELDS = new Set<string>([
  "description",
  "summary",
  "text",
  "quote",
  "profecia",
  "secondParagraph",
  "lead",
  "disclaimer",
  "opening",
  "middle",
  "closing",
  "tagline",
  "defaultDescription",
  "metaDescription",
  "emptyMessage",
  "note",
]);

export function getFieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

export function getFieldMaxLength(
  pageKey: PageKey,
  blockKey: string,
  fieldKey: string,
): number | undefined {
  if (pageKey === "home" && blockKey === "boletim" && fieldKey === "title") {
    return 42;
  }
  return FIELD_MAX_LENGTHS[fieldKey];
}

export function isFixedListField(
  pageKey: PageKey,
  blockKey: string,
  fieldKey: string,
): boolean {
  return (
    FIXED_TUPLE_FIELDS.has(fieldKey) ||
    FIXED_TUPLE_PATHS.has(`${pageKey}.${blockKey}.${fieldKey}`)
  );
}

export interface EnumOption {
  value: string;
  label: string;
}

const PAGE_KEY_OPTIONS: EnumOption[] = [
  { value: "index", label: "Página Inicial" },
  { value: "fundacao", label: "Fundação e Fundadores" },
  { value: "caminho", label: "Caminho de São José" },
  { value: "sobre", label: "Quem Somos" },
  { value: "eventos", label: "Eventos" },
  { value: "socio", label: "Ajude a Obra" },
  { value: "contato", label: "Contato" },
  { value: "cessao", label: "Chácara e Retiros" },
  { value: "hallel", label: "Hallel" },
];

export function getScopedEnumOptions(
  pageKey: PageKey,
  blockKey: string,
  fieldKey: string,
): EnumOption[] | undefined {
  if (fieldKey === "theme") {
    if (pageKey === "fundacao" && blockKey === "fundadores") {
      return [
        { value: "yellow", label: "Amarelo" },
        { value: "white", label: "Branco" },
        { value: "black", label: "Preto" },
      ];
    }
    if (pageKey === "sobre" && blockKey === "pertencas") {
      return [
        { value: "dark", label: "Escuro" },
        { value: "light", label: "Claro" },
      ];
    }
  }

  if (fieldKey === "row") {
    if (pageKey === "caminho" && blockKey === "album") {
      return [
        { value: "top", label: "Linha superior" },
        { value: "bottom", label: "Linha inferior" },
      ];
    }
    if (pageKey === "hallel" && blockKey === "galeria") {
      return [
        { value: "top", label: "Linha superior" },
        { value: "middle", label: "Linha do meio" },
        { value: "bottom", label: "Linha inferior" },
      ];
    }
  }

  if (fieldKey === "type") {
    if (pageKey === "site" && blockKey === "navigation") {
      return [
        { value: "link", label: "Link direto" },
        { value: "dropdown", label: "Menu suspenso" },
      ];
    }
    return [
      { value: "image", label: "Foto" },
      { value: "video", label: "Vídeo" },
    ];
  }

  switch (fieldKey) {
    case "align":
      return [
        { value: "left", label: "Esquerda" },
        { value: "right", label: "Direita" },
      ];
    case "orientation":
      return [
        { value: "landscape", label: "Paisagem (horizontal)" },
        { value: "portrait", label: "Retrato (vertical)" },
      ];
    case "category":
      return [
        { value: "refeitorio", label: "Refeitório" },
        { value: "externa", label: "Área externa" },
        { value: "capela", label: "Capela" },
        { value: "alojamento", label: "Alojamento" },
      ];
    case "kind":
      return [
        { value: "link-card", label: "Cartão com link" },
        { value: "location-card", label: "Cartão de localização" },
      ];
    case "variant":
      return [
        { value: "yellow", label: "Amarelo" },
        { value: "dark", label: "Escuro" },
        { value: "light", label: "Claro" },
        { value: "outline", label: "Contorno escuro" },
        { value: "outline-yellow", label: "Contorno amarelo" },
        { value: "outline-white", label: "Contorno branco" },
        { value: "ghost", label: "Discreto" },
      ];
    case "iconPosition":
      return [
        { value: "left", label: "Esquerda" },
        { value: "right", label: "Direita" },
      ];
    case "key":
      return PAGE_KEY_OPTIONS;
    default:
      return undefined;
  }
}

export function getObjectPositionFieldForImage(
  pageKey: PageKey,
  blockKey: string,
  fieldKey: string,
): string | null {
  if (fieldKey === "qrImage" || fieldKey === "poster") return null;
  if (pageKey === "caminho" && blockKey === "hero" && fieldKey === "image") {
    return "imageObjectPosition";
  }
  return "objectPosition";
}

export function getMediaAspectForField(
  pageKey: PageKey,
  blockKey: string,
  fieldKey: string,
): MediaAspectPreset {
  if (fieldKey === "qrImage") return "1:1";
  if (pageKey === "home" && blockKey === "carousel") return "16:9";
  if (pageKey === "fundacao" && blockKey === "fundadores") return "3:4";
  if (pageKey === "caminho" && blockKey === "album") return "3:4";
  if (pageKey === "cessao" && blockKey === "galeria") return "4:3";
  return "16:9";
}

export function isPublicMediaRef(
  value: unknown,
): value is { src: string; width?: number; height?: number } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.src !== "string") return false;
  const keys = Object.keys(record);
  return keys.every((k) => k === "src" || k === "width" || k === "height");
}

export function createDefaultListItem(
  sample: unknown,
  nextIndex: number,
): unknown {
  if (typeof sample === "string") {
    return "";
  }
  if (sample && typeof sample === "object" && !Array.isArray(sample)) {
    const template = structuredClone(sample) as Record<string, unknown>;
    if (typeof template.id === "string") {
      template.id = `item-${crypto.randomUUID().slice(0, 8)}`;
    }
    if (typeof template.title === "string") {
      template.title = `Novo item ${nextIndex + 1}`;
    }
    if (typeof template.label === "string") {
      template.label = `Novo item ${nextIndex + 1}`;
    }
    if (typeof template.alt === "string") {
      template.alt = `Descrição do item ${nextIndex + 1}`;
    }
    return template;
  }
  return "";
}

export function sectionName(page: PageMeta, key: string, draft: Record<string, unknown>) {
  for (const field of ["sectionTitle", "title", "srTitle", "heading"]) {
    const label = draft[field];
    if (typeof label === "string" && label.trim()) return label.trim();
  }
  return page.blockLabels[key] ?? key;
}
