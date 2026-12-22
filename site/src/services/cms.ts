import {
  PublicBootstrapSchema,
  type PublicAdSlot,
  type PublicBootstrap,
} from "@missao-servos/contracts";
import {
  caminhoAlbum,
  caminhoChapters,
  caminhoCta,
  caminhoHero,
  caminhoQuote,
  caminhoStats,
  type AlbumPhoto,
} from "../data/caminho";
import {
  cessaoFaq,
  cessaoFaqHeader,
  cessaoGalleryFilters,
  cessaoGalleryHeader,
  cessaoGalleryItems,
  cessaoHero,
  cessaoLocationCta,
  cessaoStructure,
} from "../data/cessao";
import {
  contatoBanner,
  contatoChannels,
  contatoHeader,
  contatoWelcome,
} from "../data/contato";
import {
  founders,
  foundersHeader,
  fundacaoBanner,
  fundacaoHeader,
  fundacaoStory,
} from "../data/fundacao";
import {
  hallelCta,
  hallelFooterLinks,
  hallelHero,
  hallelMedia,
  hallelMeta,
  hallelStatements,
  type HallelMediaItem,
} from "../data/hallel";
import {
  carouselSlides,
  charismCards,
  closingBannerAd,
  digitalChannels,
  digitalLeadArticle,
  digitalStats,
  frentesBannerAd,
  heroCaminhoCard,
  heroStackedCards,
  journalArticles,
  journalLeadArticle,
  liveCards,
  missionBulletinItems,
  papalQuote,
  retirosLeaderboardAd,
  sidebarPortraitAd,
  sustenteStrip,
  weeklyScheduleItems,
} from "../data/home";
import {
  footerColumns,
  headerCta,
  headerNavLeft,
  headerNavRight,
} from "../data/navigation";
import { siteConfig } from "../data/site";
import {
  membershipCards,
  membershipsHeader,
  sobreHero,
  sobreMosaic,
  sobreVideo,
  vocacionalBanner,
  vocationalHeader,
  vocationalSteps,
} from "../data/sobre";
import {
  socioForm,
  socioHeader,
  socioPillars,
  socioPillarsHeader,
  socioPix,
  socioSlides,
} from "../data/socio";
import { getConfiguredApiUrl, validateHttpBaseUrl } from "../lib/api";
import type {
  AdminAdSlotData,
  BannerCtaData,
  CarouselSlideData,
  ContactChannelData,
  FaqItemData,
  FooterColumn,
  FounderCardData,
  GalleryCategory,
  GalleryMediaItem,
  JournalArticleData,
  LiveVideoCardData,
  ManagedImageSource,
  MembershipCardData,
  NavItem,
  NavPageKey,
  NewsBulletData,
  PixConfigData,
  ScheduleItemData,
  ShowcaseCardData,
  SocialLinkData,
  StatItemData,
  StoryChapterData,
  VocationalStepData,
} from "../types/content";

const CMS_TIMEOUT_MS = 10_000;

export type HomeAdSlotId =
  | "ad-leaderboard-retiros"
  | "ad-portrait-semana-jovem"
  | "ad-frentes-hallel"
  | "ad-closing-www";

export type HomeAdSlotsMap = Record<HomeAdSlotId, AdminAdSlotData>;

export interface SiteGlobalView {
  name: string;
  shortName: string;
  brandMark: string;
  tagline: string;
  motto: string;
  defaultDescription: string;
  defaultOgImage: string;
  favicon: string;
  contact: {
    whatsappNumber: string;
    whatsappUrl: string;
    email: string;
    emailUrl: string;
    addressTitle: string;
    addressCity: string;
    addressShortCity: string;
    mapsUrl: string;
    mapsShortUrl: string;
  };
  socialLinks: SocialLinkData[];
}

export interface SiteNavigationView {
  headerNavLeft: NavItem[];
  headerNavRight: NavItem[];
  headerCta: {
    key: NavPageKey;
    label: string;
    href: string;
  };
  footerColumns: FooterColumn[];
}

export interface SiteContentView {
  global: SiteGlobalView;
  navigation: SiteNavigationView;
}

export interface HomePageContentView {
  carouselSlides: CarouselSlideData[];
  heroCaminhoCard: ShowcaseCardData;
  heroStackedCards: ShowcaseCardData[];
  frentesSectionTitle: string;
  journalLeadArticle: JournalArticleData;
  journalArticles: JournalArticleData[];
  boletimSectionTitle: string;
  missionBulletinItems: NewsBulletData[];
  programacaoSectionTitle: string;
  weeklyScheduleItems: ScheduleItemData[];
  digitalSectionTitle: string;
  digitalLeadArticle: JournalArticleData;
  digitalStats: StatItemData[];
  digitalChannels: {
    youtubeHref: string;
    youtubeLabel: string;
    facebookHref: string;
    facebookLabel: string;
  };
  liveSectionTitle: string;
  liveCards: LiveVideoCardData[];
  carismaSectionTitle: string;
  carismaSectionLinkLabel: string;
  carismaSectionLinkHref: string;
  carismaHeadline: string;
  charismCards: ShowcaseCardData[];
  sustenteStrip: {
    title: string;
    text: string;
    note: string;
    image: ManagedImageSource;
    imageAlt: string;
    objectPosition?: string;
    cta: {
      label: string;
      href: string;
      external?: boolean;
    };
  };
  papalQuote: {
    opening: string;
    middle: string;
    highlight: string;
    closing: string;
    cite: string;
  };
  ads: HomeAdSlotsMap;
}

export interface SobrePageContentView {
  hero: {
    kicker: string;
    title: string;
    descriptionLines: string[];
    image: ManagedImageSource;
    imageAlt: string;
    objectPosition?: string;
    stats: StatItemData[];
  };
  mosaic: {
    carisma: { label: string; headline: string };
    missao: { label: string; text: string };
    profeciaLabel: string;
    profecia: string;
  };
  video: {
    embedUrl: string;
    title: string;
  };
  vocationalHeader: {
    title: string;
    subtitle: string;
  };
  vocationalSteps: VocationalStepData[];
  membershipsHeader: {
    kicker: string;
    title: string;
  };
  membershipCards: MembershipCardData[];
  vocacionalBanner: BannerCtaData;
}

export interface FundacaoPageContentView {
  header: {
    title: string;
    subtitle: string;
  };
  story: {
    leadPrefix: string;
    leadRest: string;
    secondParagraph: string;
    statement: string;
    statementCite: string;
  };
  foundersHeader: {
    title: string;
    subtitle: string;
  };
  founders: FounderCardData[];
  banner: BannerCtaData;
}

export interface CaminhoAlbumPhotoView extends AlbumPhoto {
  objectPosition?: string;
}

export interface CaminhoPageContentView {
  hero: {
    label: string;
    titleLine1: string;
    titleStroke: string;
    image: ManagedImageSource;
    imageAlt: string;
    imageObjectPosition: string;
  };
  stats: StatItemData[];
  chapters: StoryChapterData[];
  quote: {
    text: string;
    author: string;
  };
  album: CaminhoAlbumPhotoView[];
  cta: {
    title: string;
    description: string;
    buttonLabel: string;
    href: string;
    external?: boolean;
  };
}

export interface HallelPageContentView {
  meta: {
    title: string;
    description: string;
  };
  hero: {
    srTitle: string;
    href?: string;
    bannerImage: ManagedImageSource;
    bannerAlt: string;
    objectPosition?: string;
  };
  statements: {
    opening: {
      quote: string;
      author: string;
    };
    closing: {
      quote: string;
    };
  };
  media: HallelMediaItem[];
  cta: {
    title: string;
    description: string;
    buttonLabel: string;
    href: string;
    external?: boolean;
  };
  footerLinks: { label: string; href: string }[];
}

export interface CessaoPageContentView {
  hero: {
    title: string;
    description: string;
    quote: string;
    cite: string;
    image: ManagedImageSource;
    imageAlt: string;
    objectPosition?: string;
    ctaLabel: string;
    ctaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  structure: {
    title: string;
    subtitle: string;
    description: string;
    specs: { title: string; detail: string }[];
    image: ManagedImageSource;
    imageAlt: string;
    objectPosition?: string;
  };
  galleryHeader: {
    title: string;
    subtitle: string;
  };
  galleryFilters: { id: GalleryCategory; label: string }[];
  galleryItems: GalleryMediaItem[];
  faqHeader: {
    title: string;
    subtitle: string;
  };
  faq: FaqItemData[];
  locationCta: BannerCtaData;
}

export interface SocioPageContentView {
  header: {
    title: string;
    subtitle: string;
    lead: string;
  };
  slides: CarouselSlideData[];
  pix: PixConfigData;
  pillarsHeader: {
    title: string;
    subtitle: string;
  };
  pillars: { title: string; description: string }[];
  form: {
    title: string;
    subtitle: string;
    action: string;
    nextUrl: string;
    subject: string;
    disclaimer: string;
    submitLabel: string;
  };
}

export interface ContatoPageContentView {
  header: {
    title: string;
    subtitle: string;
  };
  channels: ContactChannelData[];
  welcome: {
    title: string;
    subtitle: string;
    description: string;
    image: ManagedImageSource;
    imageAlt: string;
    objectPosition?: string;
  };
  banner: BannerCtaData;
}

export interface EventosPageContentView {
  header: {
    metaTitle: string;
    title: string;
    subtitle: string;
    emptyMessage: string;
    emptyCtaLabel: string;
    emptyCtaHref: string;
  };
}

const LOCAL_HOME_ADS: HomeAdSlotsMap = {
  "ad-leaderboard-retiros": { ...retirosLeaderboardAd, visible: true },
  "ad-portrait-semana-jovem": { ...sidebarPortraitAd, visible: true },
  "ad-frentes-hallel": { ...frentesBannerAd, visible: true },
  "ad-closing-www": { ...closingBannerAd, visible: true },
};

const DEFAULT_EVENTOS_HEADER: EventosPageContentView["header"] = {
  metaTitle: "Agenda e Eventos | Missão Servos",
  title: "Eventos e experiências",
  subtitle:
    "Escolha um evento para conhecer melhor, ver detalhes e acompanhar as próximas informações.",
  emptyMessage: "Nenhum evento publicado no momento.",
  emptyCtaLabel: "Fale com a missão para consultar a programação.",
  emptyCtaHref: "/contato.html",
};

export class CmsUnavailableError extends Error {
  constructor(public readonly reason: string) {
    super(`CMS bootstrap unavailable (${reason})`);
    this.name = "CmsUnavailableError";
  }
}

export function getCmsMode(
  isProd: boolean = Boolean(import.meta.env?.PROD),
): "remote" | "local" {
  const rawMode = (
    import.meta.env?.PUBLIC_CMS_MODE ??
    process.env.PUBLIC_CMS_MODE ??
    ""
  )
    .trim()
    .toLowerCase();

  if (rawMode === "local") return "local";
  if (rawMode === "remote") return "remote";
  return isProd ? "remote" : "local";
}

export function getCmsBootstrapUrl(): string {
  const explicitBase = (
    import.meta.env?.PUBLIC_CMS_URL ??
    process.env.PUBLIC_CMS_URL ??
    ""
  ).trim();
  if (explicitBase) {
    return `${validateHttpBaseUrl(explicitBase, "PUBLIC_CMS_URL")}/api/v1/public/bootstrap`;
  }

  const configuredApiUrl = getConfiguredApiUrl();
  if (configuredApiUrl) {
    return `${configuredApiUrl}/v1/public/bootstrap`;
  }

  throw new CmsUnavailableError("missing-cms-url");
}

export async function fetchCmsBootstrap(
  url: string = getCmsBootstrapUrl(),
  fetchImpl: typeof fetch = fetch,
): Promise<PublicBootstrap> {
  let reason = "network";
  try {
    const response = await fetchImpl(url, {
      signal: AbortSignal.timeout(CMS_TIMEOUT_MS),
    });
    if (!response.ok) {
      reason = `HTTP ${response.status}`;
      throw new Error(reason);
    }

    reason = "invalid-json";
    const json: unknown = await response.json();

    reason = "invalid-schema";
    const parsed = PublicBootstrapSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error(parsed.error.message);
    }

    return parsed.data;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError")
    ) {
      reason = "timeout";
    }
    throw new CmsUnavailableError(reason);
  }
}

let buildBootstrapPromise: Promise<PublicBootstrap> | undefined;

export function getCmsBootstrap(): Promise<PublicBootstrap> {
  if (!import.meta.env?.PROD) {
    return fetchCmsBootstrap();
  }
  buildBootstrapPromise ??= fetchCmsBootstrap();
  return buildBootstrapPromise;
}

export function mergeHomeAdSlots(remoteAds: PublicAdSlot[]): HomeAdSlotsMap {
  const byId = new Map(remoteAds.map((ad) => [ad.id, ad]));
  const resolveSlot = (id: HomeAdSlotId): AdminAdSlotData => {
    const fallback = LOCAL_HOME_ADS[id];
    const remote = byId.get(id);
    if (!remote) {
      return { ...fallback, visible: false };
    }
    return {
      id: remote.id,
      format: remote.format,
      visible: remote.visible,
      image: remote.media,
      alt: remote.alt,
      ariaLabel: remote.ariaLabel,
      href: remote.href,
      external: remote.external,
      objectPosition: remote.objectPosition,
    };
  };

  return {
    "ad-leaderboard-retiros": resolveSlot("ad-leaderboard-retiros"),
    "ad-portrait-semana-jovem": resolveSlot("ad-portrait-semana-jovem"),
    "ad-frentes-hallel": resolveSlot("ad-frentes-hallel"),
    "ad-closing-www": resolveSlot("ad-closing-www"),
  };
}

export async function getHomeAdSlots(): Promise<HomeAdSlotsMap> {
  if (getCmsMode() === "local") {
    return { ...LOCAL_HOME_ADS };
  }
  const bootstrap = await getCmsBootstrap();
  return mergeHomeAdSlots(bootstrap.ads);
}

export async function getSiteContent(): Promise<SiteContentView> {
  if (getCmsMode() === "local") {
    return {
      global: siteConfig,
      navigation: {
        headerNavLeft,
        headerNavRight,
        headerCta,
        footerColumns,
      },
    };
  }

  const { global, navigation } = (await getCmsBootstrap()).blocks.site;
  return {
    global: {
      ...global,
      contact: {
        ...global.contact,
        emailUrl: `mailto:${global.contact.email}`,
      },
    },
    navigation: {
      headerNavLeft: navigation.headerNavLeft,
      headerNavRight: navigation.headerNavRight,
      headerCta: navigation.headerCta,
      footerColumns: [...navigation.footerColumns],
    },
  };
}

export async function getHomePageContent(): Promise<HomePageContentView> {
  if (getCmsMode() === "local") {
    return {
      carouselSlides,
      heroCaminhoCard,
      heroStackedCards,
      frentesSectionTitle: "Nossas Frentes",
      journalLeadArticle,
      journalArticles,
      boletimSectionTitle: "Boletim da Missão",
      missionBulletinItems,
      programacaoSectionTitle: "Programação e Casa",
      weeklyScheduleItems,
      digitalSectionTitle: "Continente Digital e Lives",
      digitalLeadArticle,
      digitalStats,
      digitalChannels,
      liveSectionTitle: "Continente Digital e Lives",
      liveCards,
      carismaSectionTitle: "Carisma e Formas de Vida",
      carismaSectionLinkLabel: "Sobre a comunidade",
      carismaSectionLinkHref: "/sobre.html",
      carismaHeadline: sobreMosaic.carisma.headline,
      charismCards,
      sustenteStrip,
      papalQuote,
      ads: { ...LOCAL_HOME_ADS },
    };
  }

  const bootstrap = await getCmsBootstrap();
  const { home, sobre } = bootstrap.blocks;

  return {
    carouselSlides: home.carousel.slides,
    heroCaminhoCard: home.hero_showcase.mainCard,
    heroStackedCards: [...home.hero_showcase.stackedCards],
    frentesSectionTitle: home.frentes.sectionTitle,
    journalLeadArticle: home.frentes.leadArticle,
    journalArticles: [...home.frentes.articles],
    boletimSectionTitle: home.boletim.sectionTitle,
    missionBulletinItems: home.boletim.items,
    programacaoSectionTitle: home.programacao.sectionTitle,
    weeklyScheduleItems: home.programacao.items,
    digitalSectionTitle:
      home.digital.sectionTitle ?? "Continente Digital e Lives",
    digitalLeadArticle: home.digital.leadArticle,
    digitalStats: [...home.digital.stats],
    digitalChannels: home.digital.channels,
    liveSectionTitle: home.lives.sectionTitle ?? "Continente Digital e Lives",
    liveCards: [...home.lives.cards],
    carismaSectionTitle: home.carisma.sectionTitle,
    carismaSectionLinkLabel:
      home.carisma.sectionLinkLabel ?? "Sobre a comunidade",
    carismaSectionLinkHref: home.carisma.sectionLinkHref ?? "/sobre.html",
    carismaHeadline: sobre.mosaico.carisma.headline,
    charismCards: [...home.carisma.cards],
    sustenteStrip: home.sustente,
    papalQuote: home.citacao,
    ads: mergeHomeAdSlots(bootstrap.ads),
  };
}

export async function getSobrePageContent(): Promise<SobrePageContentView> {
  if (getCmsMode() === "local") {
    return {
      hero: sobreHero,
      mosaic: sobreMosaic,
      video: sobreVideo,
      vocationalHeader,
      vocationalSteps,
      membershipsHeader,
      membershipCards,
      vocacionalBanner,
    };
  }

  const { sobre } = (await getCmsBootstrap()).blocks;
  return {
    hero: {
      ...sobre.hero,
      stats: [...sobre.hero.stats],
    },
    mosaic: sobre.mosaico,
    video: sobre.video,
    vocationalHeader: {
      title: sobre.vocacional.title,
      subtitle: sobre.vocacional.subtitle,
    },
    vocationalSteps: [...sobre.vocacional.steps],
    membershipsHeader: {
      kicker: sobre.pertencas.kicker,
      title: sobre.pertencas.title,
    },
    membershipCards: [...sobre.pertencas.cards],
    vocacionalBanner: sobre.cta,
  };
}

export async function getFundacaoPageContent(): Promise<FundacaoPageContentView> {
  if (getCmsMode() === "local") {
    return {
      header: fundacaoHeader,
      story: fundacaoStory,
      foundersHeader,
      founders,
      banner: fundacaoBanner,
    };
  }

  const { fundacao } = (await getCmsBootstrap()).blocks;
  return {
    header: {
      title: fundacao.abertura.title,
      subtitle: fundacao.abertura.subtitle,
    },
    story: {
      leadPrefix: fundacao.abertura.leadPrefix,
      leadRest: fundacao.abertura.leadRest,
      secondParagraph: fundacao.abertura.secondParagraph,
      statement: fundacao.abertura.statement,
      statementCite: fundacao.abertura.statementCite,
    },
    foundersHeader: {
      title: fundacao.fundadores.title,
      subtitle: fundacao.fundadores.subtitle,
    },
    founders: [...fundacao.fundadores.items],
    banner: fundacao.cta,
  };
}

export async function getCaminhoPageContent(): Promise<CaminhoPageContentView> {
  if (getCmsMode() === "local") {
    return {
      hero: caminhoHero,
      stats: caminhoStats,
      chapters: caminhoChapters,
      quote: caminhoQuote,
      album: caminhoAlbum,
      cta: { ...caminhoCta, external: true },
    };
  }

  const { caminho } = (await getCmsBootstrap()).blocks;
  return {
    hero: caminho.hero,
    stats: [...caminho.stats.items],
    chapters: [...caminho.capitulos.items],
    quote: caminho.citacao,
    album: caminho.album.items,
    cta: caminho.cta,
  };
}

export async function getHallelPageContent(): Promise<HallelPageContentView> {
  if (getCmsMode() === "local") {
    return {
      meta: hallelMeta,
      hero: hallelHero,
      statements: hallelStatements,
      media: hallelMedia,
      cta: { ...hallelCta, external: true },
      footerLinks: hallelFooterLinks,
    };
  }

  const { hallel } = (await getCmsBootstrap()).blocks;
  return {
    meta: {
      title: hallel.hero.metaTitle,
      description: hallel.hero.metaDescription,
    },
    hero: {
      srTitle: hallel.hero.srTitle,
      href: hallel.hero.href,
      bannerImage: hallel.hero.bannerImage,
      bannerAlt: hallel.hero.bannerAlt,
      objectPosition: hallel.hero.objectPosition,
    },
    statements: hallel.frases,
    media: hallel.galeria.items,
    cta: hallel.cta,
    footerLinks: hallelFooterLinks,
  };
}

export async function getCessaoPageContent(): Promise<CessaoPageContentView> {
  if (getCmsMode() === "local") {
    return {
      hero: cessaoHero,
      structure: cessaoStructure,
      galleryHeader: cessaoGalleryHeader,
      galleryFilters: cessaoGalleryFilters,
      galleryItems: cessaoGalleryItems,
      faqHeader: cessaoFaqHeader,
      faq: cessaoFaq,
      locationCta: cessaoLocationCta,
    };
  }

  const { cessao } = (await getCmsBootstrap()).blocks;
  return {
    hero: cessao.hero,
    structure: {
      title: cessao.estrutura.title,
      subtitle: cessao.estrutura.subtitle,
      description: cessao.estrutura.description,
      specs: [...cessao.estrutura.specs],
      image: cessao.estrutura.image,
      imageAlt: cessao.estrutura.imageAlt,
      objectPosition: cessao.estrutura.objectPosition,
    },
    galleryHeader: {
      title: cessao.galeria.title,
      subtitle: cessao.galeria.subtitle,
    },
    galleryFilters: cessaoGalleryFilters,
    galleryItems: cessao.galeria.items,
    faqHeader: {
      title: cessao.faq.title,
      subtitle: cessao.faq.subtitle,
    },
    faq: cessao.faq.items,
    locationCta: cessao.cta,
  };
}

export async function getSocioPageContent(): Promise<SocioPageContentView> {
  if (getCmsMode() === "local") {
    return {
      header: socioHeader,
      slides: socioSlides,
      pix: socioPix,
      pillarsHeader: socioPillarsHeader,
      pillars: socioPillars,
      form: socioForm,
    };
  }

  const { socio } = (await getCmsBootstrap()).blocks;
  return {
    header: socio.hero,
    slides: socio.frutos.slides,
    pix: socio.pix,
    pillarsHeader: {
      title: socio.pilares.title,
      subtitle: socio.pilares.subtitle,
    },
    pillars: [...socio.pilares.items],
    form: socio.formulario,
  };
}

export async function getContatoPageContent(): Promise<ContatoPageContentView> {
  if (getCmsMode() === "local") {
    return {
      header: contatoHeader,
      channels: contatoChannels,
      welcome: contatoWelcome,
      banner: contatoBanner,
    };
  }

  const { contato } = (await getCmsBootstrap()).blocks;
  return {
    header: contato.hero,
    channels: [...contato.canais.items],
    welcome: contato.boas_vindas,
    banner: contato.cta,
  };
}

export async function getEventosPageContent(): Promise<EventosPageContentView> {
  if (getCmsMode() === "local") {
    return { header: DEFAULT_EVENTOS_HEADER };
  }

  const { eventos } = (await getCmsBootstrap()).blocks;
  return { header: eventos.header };
}
