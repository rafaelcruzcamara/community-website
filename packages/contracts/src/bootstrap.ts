import { z } from "zod";
import { PublicAdSlotSchema } from "./ads";
import {
  CaminhoAlbumBlockSchema,
  CaminhoCapitulosBlockSchema,
  CaminhoCitacaoBlockSchema,
  CaminhoCtaBlockSchema,
  CaminhoHeroBlockSchema,
  CaminhoPageBlocksSchema,
  CaminhoStatsBlockSchema,
} from "./blocks/caminho";
import {
  CessaoCtaBlockSchema,
  CessaoEstruturaBlockSchema,
  CessaoFaqBlockSchema,
  CessaoGaleriaBlockSchema,
  CessaoHeroBlockSchema,
  CessaoPageBlocksSchema,
} from "./blocks/cessao";
import {
  ContatoBoasVindasBlockSchema,
  ContatoCanaisBlockSchema,
  ContatoCtaBlockSchema,
  ContatoHeroBlockSchema,
  ContatoPageBlocksSchema,
} from "./blocks/contato";
import {
  EventosHeaderBlockSchema,
  EventosPageBlocksSchema,
} from "./blocks/eventos";
import {
  FundacaoAberturaBlockSchema,
  FundacaoCtaBlockSchema,
  FundacaoFundadoresBlockSchema,
  FundacaoPageBlocksSchema,
} from "./blocks/fundacao";
import {
  HallelCtaBlockSchema,
  HallelFrasesBlockSchema,
  HallelGaleriaBlockSchema,
  HallelHeroBlockSchema,
  HallelPageBlocksSchema,
} from "./blocks/hallel";
import {
  HomeBoletimBlockSchema,
  HomeCarismaBlockSchema,
  HomeCarouselBlockSchema,
  HomeCitacaoBlockSchema,
  HomeDigitalBlockSchema,
  HomeFrentesBlockSchema,
  HomeHeroShowcaseBlockSchema,
  HomeLivesBlockSchema,
  HomePageBlocksSchema,
  HomeProgramacaoBlockSchema,
  HomeSustenteBlockSchema,
} from "./blocks/home";
import {
  SiteGlobalBlockSchema,
  SiteNavigationBlockSchema,
  SitePageBlocksSchema,
} from "./blocks/site";
import {
  SobreCtaBlockSchema,
  SobreHeroBlockSchema,
  SobreMosaicoBlockSchema,
  SobrePageBlocksSchema,
  SobrePertencasBlockSchema,
  SobreVideoBlockSchema,
  SobreVocacionalBlockSchema,
} from "./blocks/sobre";
import {
  SocioFormularioBlockSchema,
  SocioFrutosBlockSchema,
  SocioHeroBlockSchema,
  SocioPageBlocksSchema,
  SocioPilaresBlockSchema,
  SocioPixBlockSchema,
} from "./blocks/socio";
import { IsoDateTimeSchema, type PageKey } from "./common";
import { EventSchema } from "./events";

export const BOOTSTRAP_SCHEMA_VERSION = 1 as const;

export const PageBlocksMapSchema = z
  .object({
    site: SitePageBlocksSchema,
    home: HomePageBlocksSchema,
    sobre: SobrePageBlocksSchema,
    fundacao: FundacaoPageBlocksSchema,
    caminho: CaminhoPageBlocksSchema,
    hallel: HallelPageBlocksSchema,
    cessao: CessaoPageBlocksSchema,
    socio: SocioPageBlocksSchema,
    contato: ContatoPageBlocksSchema,
    eventos: EventosPageBlocksSchema,
  })
  .strict();

export type PageBlocksMap = z.infer<typeof PageBlocksMapSchema>;

export const PublicBootstrapSchema = z
  .object({
    schemaVersion: z.literal(BOOTSTRAP_SCHEMA_VERSION),
    generatedAt: IsoDateTimeSchema,
    blocks: PageBlocksMapSchema,
    ads: z.array(PublicAdSlotSchema).max(20),
    events: z.array(EventSchema).max(200),
  })
  .strict();

export type PublicBootstrap = z.infer<typeof PublicBootstrapSchema>;

export const CONTENT_BLOCK_SCHEMAS: Record<
  PageKey,
  Record<string, z.ZodType>
> = {
  site: {
    global: SiteGlobalBlockSchema,
    navigation: SiteNavigationBlockSchema,
  },
  home: {
    carousel: HomeCarouselBlockSchema,
    hero_showcase: HomeHeroShowcaseBlockSchema,
    frentes: HomeFrentesBlockSchema,
    boletim: HomeBoletimBlockSchema,
    programacao: HomeProgramacaoBlockSchema,
    digital: HomeDigitalBlockSchema,
    lives: HomeLivesBlockSchema,
    carisma: HomeCarismaBlockSchema,
    sustente: HomeSustenteBlockSchema,
    citacao: HomeCitacaoBlockSchema,
  },
  sobre: {
    hero: SobreHeroBlockSchema,
    mosaico: SobreMosaicoBlockSchema,
    video: SobreVideoBlockSchema,
    vocacional: SobreVocacionalBlockSchema,
    pertencas: SobrePertencasBlockSchema,
    cta: SobreCtaBlockSchema,
  },
  fundacao: {
    abertura: FundacaoAberturaBlockSchema,
    fundadores: FundacaoFundadoresBlockSchema,
    cta: FundacaoCtaBlockSchema,
  },
  caminho: {
    hero: CaminhoHeroBlockSchema,
    stats: CaminhoStatsBlockSchema,
    capitulos: CaminhoCapitulosBlockSchema,
    citacao: CaminhoCitacaoBlockSchema,
    album: CaminhoAlbumBlockSchema,
    cta: CaminhoCtaBlockSchema,
  },
  hallel: {
    hero: HallelHeroBlockSchema,
    frases: HallelFrasesBlockSchema,
    galeria: HallelGaleriaBlockSchema,
    cta: HallelCtaBlockSchema,
  },
  cessao: {
    hero: CessaoHeroBlockSchema,
    estrutura: CessaoEstruturaBlockSchema,
    galeria: CessaoGaleriaBlockSchema,
    faq: CessaoFaqBlockSchema,
    cta: CessaoCtaBlockSchema,
  },
  socio: {
    hero: SocioHeroBlockSchema,
    frutos: SocioFrutosBlockSchema,
    pix: SocioPixBlockSchema,
    pilares: SocioPilaresBlockSchema,
    formulario: SocioFormularioBlockSchema,
  },
  contato: {
    hero: ContatoHeroBlockSchema,
    canais: ContatoCanaisBlockSchema,
    boas_vindas: ContatoBoasVindasBlockSchema,
    cta: ContatoCtaBlockSchema,
  },
  eventos: {
    header: EventosHeaderBlockSchema,
  },
};

export function getContentBlockSchema(
  pageKey: PageKey,
  blockKey: string,
): z.ZodType | undefined {
  if (!Object.hasOwn(CONTENT_BLOCK_SCHEMAS, pageKey)) {
    return undefined;
  }
  const pageMap = CONTENT_BLOCK_SCHEMAS[pageKey];
  if (!Object.hasOwn(pageMap, blockKey)) {
    return undefined;
  }
  return pageMap[blockKey];
}
