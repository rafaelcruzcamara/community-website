import type { ImageMetadata } from "astro";

/**
 * Proporções oficiais padronizadas do site (docs/PLAN.md §5).
 * Reduz todas as artes/fotos do projeto a 3 formatos consistentes.
 */
export type AspectRatio = "16:9" | "4:3" | "1:1";

/**
 * Aceita tanto imagem local otimizada pelo Astro (`ImageMetadata`)
 * quanto URL remota (`{ src: string }`), preparando o site para
 * receber uploads de um futuro painel admin (R2 / Cloudinary) sem retrabalho.
 */
export type ManagedImageSource =
  | ImageMetadata
  | {
      src: string;
      width?: number;
      height?: number;
    };

export interface MediaAsset {
  image: ManagedImageSource;
  alt: string;
  ratio: AspectRatio;
  objectPosition?: string;
}

export interface ActionLink {
  label: string;
  href: string;
  external?: boolean;
  variant?:
    | "yellow"
    | "dark"
    | "light"
    | "outline"
    | "outline-yellow"
    | "outline-white"
    | "ghost";
  icon?: string;
  iconPosition?: "left" | "right";
  ariaLabel?: string;
}

export type NavPageKey =
  | "index"
  | "fundacao"
  | "caminho"
  | "sobre"
  | "eventos"
  | "socio"
  | "contato"
  | "cessao"
  | "hallel";

export interface NavLinkItem {
  type: "link";
  key: NavPageKey;
  label: string;
  href: string;
}

export interface NavDropdownItem {
  type: "dropdown";
  id: string;
  label: string;
  keys: NavPageKey[];
  items: {
    key?: NavPageKey;
    label: string;
    description?: string;
    href: string;
  }[];
}

export type NavItem = NavLinkItem | NavDropdownItem;

export interface FooterColumn {
  title: string;
  links: {
    label: string;
    href: string;
    external?: boolean;
    icon?: string;
  }[];
}

export interface SocialLinkData {
  href: string;
  icon: string;
  label: string;
  className: string;
}

export interface CarouselSlideData {
  id: string;
  image: ManagedImageSource;
  alt: string;
  href?: string;
  external?: boolean;
}

export interface CardAvatarItem {
  image: ManagedImageSource;
  alt: string;
  objectPosition?: string;
}

export interface MediaCardData {
  id: string;
  badge?: string;
  title: string;
  description?: string;
  image: ManagedImageSource;
  alt: string;
  ratio: AspectRatio;
  objectPosition?: string;
  href: string;
  external?: boolean;
  avatars?: CardAvatarItem[];
  avatarCount?: string;
  ariaLabel?: string;
}

export interface EditorialCardData {
  id: string;
  badge?: string;
  badgeVariant?: "black" | "live" | "soft";
  title: string;
  highlight?: string;
  description: string;
  theme: "light" | "dark" | "yellow";
  cta?: ActionLink;
}

export interface BannerCtaData {
  id: string;
  badge: string;
  title: string;
  highlight?: string;
  description: string;
  image: ManagedImageSource;
  alt: string;
  cta: ActionLink;
  secondaryCta?: ActionLink;
}

export interface StatItemData {
  value: string;
  numericTarget?: number;
  suffix?: string;
  label: string;
  description?: string;
}

export interface FounderCardData {
  id: string;
  role: string;
  name: string;
  quote: string;
  theme: "yellow" | "white" | "black";
  image: ManagedImageSource;
  alt: string;
}

export interface StoryChapterData {
  id: string;
  number: string;
  title: string;
  text: string;
  align: "left" | "right";
  image: ManagedImageSource;
  alt: string;
}

export type GalleryCategory =
  "all" | "refeitorio" | "externa" | "capela" | "alojamento";

export type GalleryMediaItem =
  | {
      id: string;
      type: "image";
      category: Exclude<GalleryCategory, "all">;
      image: ManagedImageSource;
      alt: string;
      label: string;
    }
  | {
      id: string;
      type: "video";
      category: Exclude<GalleryCategory, "all">;
      src: string;
      label: string;
    };

export interface FaqItemData {
  id: string;
  question: string;
  answerHtml: string;
}

export interface VocationalStepData {
  number: string;
  title: string;
  description: string;
}

export interface MembershipCardData {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
  theme: "dark" | "light";
  image: ManagedImageSource;
  alt: string;
}

export interface ContactChannelData {
  id: string;
  label: string;
  title: string;
  lines: string[];
  icon: string;
  actionLabel: string;
  href: string;
  external?: boolean;
  kind: "link-card" | "location-card";
  actionIcon?: string;
}

export interface PixConfigData {
  title: string;
  description: string;
  keyLabel: string;
  keyValue: string;
  beneficiary: string;
  qrImage: ManagedImageSource;
  qrAlt: string;
}

/**
 * Contratos editoriais do Portal Home (jornal, colunas, boletim e anúncios internos).
 * Prontos para edição futura via painel admin sem alterar o layout fixo.
 */
export interface NewsBulletData {
  id: string;
  title: string;
  tag: string;
  href: string;
  external?: boolean;
}

export interface JournalArticleData {
  id: string;
  title: string;
  summary: string;
  image: ManagedImageSource;
  alt: string;
  objectPosition?: string;
  href: string;
  external?: boolean;
}

export interface ScheduleItemData {
  id: string;
  when: string;
  title: string;
  href: string;
  external?: boolean;
}

/**
 * Anúncio limpo do admin: apenas imagem (arte pronta) + link.
 * Formatos suportados (pasta src/assets/images/ads/):
 * - leaderboard: faixa horizontal cheia 3:1 (1200×400 / 900×300)
 * - wide: par horizontal lado a lado 9:4 (900×400)
 * - portrait: cartaz vertical lateral 4:5 (1080×1350)
 * - rect: lateral retangular 16:9 (640×360)
 * - square: banner quadrado 1:1 (600×600)
 */
export type AdminAdFormat =
  "leaderboard" | "wide" | "portrait" | "rect" | "square";

export interface AdminAdSlotData {
  id: string;
  format: AdminAdFormat;
  image: ManagedImageSource;
  alt: string;
  ariaLabel: string;
  href: string;
  external?: boolean;
  objectPosition?: string;
}

export interface ShowcaseCardSlide {
  image: ManagedImageSource;
  alt: string;
  objectPosition?: string;
}

export interface ShowcaseCardData {
  id: string;
  title: string;
  subtitle: string;
  image: ManagedImageSource;
  alt: string;
  objectPosition?: string;
  slides?: ShowcaseCardSlide[];
  href: string;
  external?: boolean;
  ariaLabel?: string;
}

export interface LiveVideoCardData {
  id: string;
  title: string;
  meta: string;
  image: ManagedImageSource;
  alt: string;
  href: string;
  external?: boolean;
}
