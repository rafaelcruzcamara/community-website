import fs from "node:fs";
import path from "node:path";
import type {
  MediaFolder,
  MediaKind,
  MediaMimeType,
} from "@missao-servos/contracts";
import { extensionForMime, inspectMediaBuffer } from "./magic-bytes";

export interface SiteAssetMapping {
  seedKey: string;
  baseStorageKey: string;
  folder: MediaFolder;
  sourceRelativePath: string;
  altDefault: string;
  fixedMediaId?: string;
}

export interface InspectedSiteAsset extends SiteAssetMapping {
  absolutePath: string;
  storageKey: string;
  kind: MediaKind;
  mimeType: MediaMimeType;
  sizeBytes: number;
  width: number | null;
  height: number | null;
}

export interface MediaUrlReplacement {
  url: string;
  width: number | null;
  height: number | null;
}

export const SITE_ASSET_MANIFEST: readonly SiteAssetMapping[] = [
  // Anúncios (preservam os IDs fixos referenciados pelas FKs de ad_slots)
  {
    seedKey: "ads/retiro-locacao.webp",
    baseStorageKey: "ads/retiro-locacao",
    folder: "ads",
    sourceRelativePath: "site/src/assets/images/home/retiro-locacao.png",
    altDefault: "Chácara São José — Faça o seu retiro conosco",
    fixedMediaId: "20000000-0000-4000-8000-000000000001",
  },
  {
    seedKey: "ads/semana-jovem.webp",
    baseStorageKey: "ads/semana-jovem",
    folder: "ads",
    sourceRelativePath:
      "site/src/assets/images/ads/semana-jovem-portrait.jpg",
    altDefault: "Semana Jovem — Comunidade Missão Servos do Espírito Santo",
    fixedMediaId: "20000000-0000-4000-8000-000000000002",
  },
  {
    seedKey: "ads/duplo-hallel.webp",
    baseStorageKey: "ads/duplo-hallel",
    folder: "ads",
    sourceRelativePath: "site/src/assets/images/ads/duplo-hallel-900x400.jpg",
    altDefault: "Acampamento Hallel — Missão Servos",
    fixedMediaId: "20000000-0000-4000-8000-000000000003",
  },
  {
    seedKey: "ads/vida-fraterna.webp",
    baseStorageKey: "ads/vida-fraterna",
    folder: "ads",
    sourceRelativePath: "site/src/assets/images/home/vdafraterna.png",
    altDefault: "Vida Fraterna — Comunidade Missão Servos do Espírito Santo",
    fixedMediaId: "20000000-0000-4000-8000-000000000004",
  },

  // Caminho de São José
  {
    seedKey: "caminho/hero-estrada.webp",
    baseStorageKey: "caminho/hero-estrada",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/hero-estrada.webp",
    altDefault: "Estrada do Caminho de São José",
  },
  {
    seedKey: "caminho/cap-01-partida.webp",
    baseStorageKey: "caminho/cap-01-partida",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/cap-01-partida.webp",
    altDefault: "Peregrino iniciando o Caminho de São José",
  },
  {
    seedKey: "caminho/cap-02-trajeto.webp",
    baseStorageKey: "caminho/cap-02-trajeto",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/cap-02-trajeto.webp",
    altDefault: "Crucifixo na mão durante a caminhada",
  },
  {
    seedKey: "caminho/cap-03-graca.webp",
    baseStorageKey: "caminho/cap-03-graca",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/cap-03-graca.jpg",
    altDefault: "Chegada e celebração no Vale",
  },
  {
    seedKey: "caminho/album-01.webp",
    baseStorageKey: "caminho/album-01",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/album-01.jpg",
    altDefault: "Peregrinos reunidos durante pregação no Caminho",
  },
  {
    seedKey: "caminho/album-02.webp",
    baseStorageKey: "caminho/album-02",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/album-02.jpg",
    altDefault: "Cajados com fitas e intenções no Caminho",
  },
  {
    seedKey: "caminho/album-03.webp",
    baseStorageKey: "caminho/album-03",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/album-03.jpg",
    altDefault: "Abraço entre peregrinos no Caminho de São José",
  },
  {
    seedKey: "caminho/album-04.webp",
    baseStorageKey: "caminho/album-04",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/album-04.jpg",
    altDefault: "Peregrinos sorrindo com cajado na estrada",
  },
  {
    seedKey: "caminho/album-05.webp",
    baseStorageKey: "caminho/album-05",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/album-05.jpg",
    altDefault: "Peregrino carregando a cruz na caminhada",
  },
  {
    seedKey: "caminho/album-06.webp",
    baseStorageKey: "caminho/album-06",
    folder: "caminho",
    sourceRelativePath: "site/src/assets/images/caminho/album-06.jpg",
    altDefault: "Religiosos celebrando durante o Caminho de São José",
  },

  // Chácara / Cessão
  {
    seedKey: "chacara/sao-jose-bizantino.webp",
    baseStorageKey: "chacara/sao-jose-bizantino",
    folder: "chacara",
    sourceRelativePath:
      "site/src/assets/images/chacara/Sao-Jose-Bizantino.png",
    altDefault: "Ilustração bizantina de São José na Chácara São José",
  },
  {
    seedKey: "chacara/igreja-lado-2.webp",
    baseStorageKey: "chacara/igreja-lado-2",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/igreja-lado-2.jpg",
    altDefault: "Vista externa da Capela na Chácara São José",
  },
  {
    seedKey: "chacara/nossa-senhora.webp",
    baseStorageKey: "chacara/nossa-senhora",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/nossa-senhora.jpg",
    altDefault: "Imagem de Nossa Senhora na Chácara São José",
  },
  {
    seedKey: "chacara/refeitorio.webp",
    baseStorageKey: "chacara/refeitorio",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/refeitorio.jpeg",
    altDefault: "Refeitório da Chácara São José",
  },
  {
    seedKey: "chacara/quarto-1.webp",
    baseStorageKey: "chacara/quarto-1",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/quarto-1.jpg",
    altDefault: "Alojamento coletivo da Chácara São José",
  },
  {
    seedKey: "chacara/auditorio.webp",
    baseStorageKey: "chacara/auditorio",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/auditorio.jpg",
    altDefault: "Auditório para formações da Chácara São José",
  },
  {
    seedKey: "chacara/estrada-entrada.webp",
    baseStorageKey: "chacara/estrada-entrada",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/estrada-entrada.jpg",
    altDefault: "Estrada de acesso à Chácara São José",
  },
  {
    seedKey: "chacara/capela-interior.webp",
    baseStorageKey: "chacara/capela-interior",
    folder: "chacara",
    sourceRelativePath: "site/src/assets/images/chacara/1.webp",
    altDefault: "Interior da Capela da Missão Servos",
  },
  {
    seedKey: "chacara/chacara-igreja.mp4",
    baseStorageKey: "chacara/chacara-igreja",
    folder: "chacara",
    sourceRelativePath: "site/public/media/videos/chacara-igreja.mp4",
    altDefault: "Vídeo da capela na Chácara São José",
  },

  // Fundação
  {
    seedKey: "fundacao/robson-mialho.webp",
    baseStorageKey: "fundacao/robson-mialho",
    folder: "fundacao",
    sourceRelativePath: "site/src/assets/images/fundacao/robson-mialho.png",
    altDefault: "Robson Mialho — Fundador",
  },
  {
    seedKey: "fundacao/irany-cruz.webp",
    baseStorageKey: "fundacao/irany-cruz",
    folder: "fundacao",
    sourceRelativePath: "site/src/assets/images/fundacao/irany-cruz.png",
    altDefault: "Irany Cruz — Cofundadora",
  },
  {
    seedKey: "fundacao/dona-cila.webp",
    baseStorageKey: "fundacao/dona-cila",
    folder: "fundacao",
    sourceRelativePath: "site/src/assets/images/fundacao/dona-cila.png",
    altDefault: "Dona Cila — Cofundadora",
  },

  // Hallel
  {
    seedKey: "hallel/hhh.webp",
    baseStorageKey: "hallel/hhh",
    folder: "hallel",
    sourceRelativePath: "site/src/assets/images/hallel/hhh.webp",
    altDefault: "Jovens em abraço e oração no Hallel",
  },
  {
    seedKey: "hallel/hallel-palco.webp",
    baseStorageKey: "hallel/hallel-palco",
    folder: "hallel",
    sourceRelativePath: "site/src/assets/images/hallel/hallel-palco.jpg",
    altDefault: "Juventude reunida com mãos erguidas no louvor do Hallel",
  },
  {
    seedKey: "hallel/cruz.webp",
    baseStorageKey: "hallel/cruz",
    folder: "hallel",
    sourceRelativePath: "site/src/assets/images/hallel/cruz.jpeg",
    altDefault: "Jovens com as mãos estendidas em direção à cruz",
  },
  {
    seedKey: "hallel/abraco-1.webp",
    baseStorageKey: "hallel/abraco-1",
    folder: "hallel",
    sourceRelativePath: "site/src/assets/images/hallel/abraco-1.jpeg",
    altDefault: "Abraço fraterno durante o acampamento Hallel",
  },
  {
    seedKey: "hallel/abraco-2.webp",
    baseStorageKey: "hallel/abraco-2",
    folder: "hallel",
    sourceRelativePath: "site/src/assets/images/hallel/abraco-2.jpeg",
    altDefault: "Momento de oração no Hallel",
  },
  {
    seedKey: "hallel/hallel-2026-poster.webp",
    baseStorageKey: "hallel/hallel-2026-poster",
    folder: "hallel",
    sourceRelativePath: "site/src/assets/images/hallel/hallel-2026-poster.png",
    altDefault: "Poster Hallel 2026",
  },
  {
    seedKey: "hallel/hallel-lual.mp4",
    baseStorageKey: "hallel/hallel-lual",
    folder: "hallel",
    sourceRelativePath: "site/public/media/videos/hallel-lual.mp4",
    altDefault: "Vídeo do lual ao redor da fogueira no Hallel",
  },
  {
    seedKey: "hallel/hallel-encontro.mp4",
    baseStorageKey: "hallel/hallel-encontro",
    folder: "hallel",
    sourceRelativePath: "site/public/media/videos/hallel-encontro.mp4",
    altDefault: "Vídeo dos momentos de encontro no Hallel",
  },

  // Home & Contato
  {
    seedKey: "home/banner-principal.webp",
    baseStorageKey: "home/banner-principal",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/banner-principal.png",
    altDefault: "Banner principal da Missão Servos",
  },
  {
    seedKey: "home/post-pent.webp",
    baseStorageKey: "home/post-pent",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/post-pent.jpg",
    altDefault: "Novidades da Missão Servos",
  },
  {
    seedKey: "home/caminho-ref-bg.webp",
    baseStorageKey: "home/caminho-ref-bg",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/caminho-ref-bg.jpg",
    altDefault: "Peregrinos em momento de abraço no Caminho de São José",
  },
  {
    seedKey: "home/caminho-destaque.webp",
    baseStorageKey: "home/caminho-destaque",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/caminho-destaque.jpg",
    altDefault: "Caminhada dos peregrinos rumo ao Vale de São José",
  },
  {
    seedKey: "home/vida-missao.webp",
    baseStorageKey: "home/vida-missao",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/vida-missao.jpg",
    altDefault: "Dia a dia dos missionários na casa de missão",
  },
  {
    seedKey: "home/missionarios-veteranos.webp",
    baseStorageKey: "home/missionarios-veteranos",
    folder: "home",
    sourceRelativePath:
      "site/src/assets/images/home/missionarios-veteranos.jpg",
    altDefault: "Missionários da Missão Servos do Espírito Santo",
  },
  {
    seedKey: "home/grupo-oracao.webp",
    baseStorageKey: "home/grupo-oracao",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/grupo-oracao.jpg",
    altDefault: "Grupo de oração da Missão Servos",
  },
  {
    seedKey: "home/fogueirahallel.webp",
    baseStorageKey: "home/fogueirahallel",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/fogueirahallel.png",
    altDefault: "Fogueira e juventude reunida no Hallel",
  },
  {
    seedKey: "home/caminho-card.webp",
    baseStorageKey: "home/caminho-card",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/caminho-card.jpg",
    altDefault: "Peregrinação do Caminho de São José",
  },
  {
    seedKey: "home/live-bastidores.webp",
    baseStorageKey: "home/live-bastidores",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/live-bastidores.jpg",
    altDefault: "Bastidores das transmissões ao vivo da Missão Servos",
  },
  {
    seedKey: "home/live-bom-dia.webp",
    baseStorageKey: "home/live-bom-dia",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/live-bom-dia.jpg",
    altDefault: "Live Bom dia com São José",
  },
  {
    seedKey: "home/live-terco.webp",
    baseStorageKey: "home/live-terco",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/live-terco.jpg",
    altDefault: "Live Terço das Famílias",
  },
  {
    seedKey: "home/live-especial.webp",
    baseStorageKey: "home/live-especial",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/live-especial.jpg",
    altDefault: "Live Especial XIII Aniversário da Missão Servos",
  },
  {
    seedKey: "home/vidabanner.webp",
    baseStorageKey: "home/vidabanner",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/vidabanner.png",
    altDefault: "Consagrados da Comunidade de Vida",
  },
  {
    seedKey: "home/3elobanner.webp",
    baseStorageKey: "home/3elobanner",
    folder: "home",
    sourceRelativePath: "site/src/assets/images/home/3elobanner.png",
    altDefault: "Membros do Terceiro Elo",
  },
  {
    seedKey: "home/contato-sao-jose.webp",
    baseStorageKey: "home/contato-sao-jose",
    folder: "contato",
    sourceRelativePath: "site/src/assets/images/home/Contato-Sao-Jose.webp",
    altDefault: "Ilustração de São José com símbolos de contato da Missão",
  },

  // Sobre
  {
    seedKey: "sobre/hero-missionarios.webp",
    baseStorageKey: "sobre/hero-missionarios",
    folder: "sobre",
    sourceRelativePath: "site/src/assets/images/sobre/hero-missionarios.png",
    altDefault: "Missionários da Missão Servos",
  },
  {
    seedKey: "sobre/amigos-comunidade.webp",
    baseStorageKey: "sobre/amigos-comunidade",
    folder: "sobre",
    sourceRelativePath: "site/src/assets/images/sobre/amigos-comunidade.jpg",
    altDefault: "Amigos da Comunidade",
  },
  {
    seedKey: "sobre/vocacional-banner.webp",
    baseStorageKey: "sobre/vocacional-banner",
    folder: "sobre",
    sourceRelativePath: "site/src/assets/images/sobre/vocacional-banner.png",
    altDefault: "Chamado Vocacional",
  },

  // Sócio / Benfeitor
  {
    seedKey: "socio/missao-01.webp",
    baseStorageKey: "socio/missao-01",
    folder: "socio",
    sourceRelativePath: "site/src/assets/images/socio/missao-01.jpg",
    altDefault: "Frutos da Missão Servos 1",
  },
  {
    seedKey: "socio/missao-02.webp",
    baseStorageKey: "socio/missao-02",
    folder: "socio",
    sourceRelativePath: "site/src/assets/images/socio/missao-02.jpg",
    altDefault: "Frutos da Missão Servos 2",
  },
  {
    seedKey: "socio/missao-03.webp",
    baseStorageKey: "socio/missao-03",
    folder: "socio",
    sourceRelativePath: "site/src/assets/images/socio/missao-03.jpg",
    altDefault: "Frutos da Missão Servos 3",
  },
  {
    seedKey: "socio/missao-04.webp",
    baseStorageKey: "socio/missao-04",
    folder: "socio",
    sourceRelativePath: "site/src/assets/images/socio/missao-04.jpg",
    altDefault: "Missionárias em visita e acolhida com a imagem de São José",
  },
  {
    seedKey: "socio/missao-05.webp",
    baseStorageKey: "socio/missao-05",
    folder: "socio",
    sourceRelativePath: "site/src/assets/images/socio/missao-05.jpg",
    altDefault: "Frutos da Missão Servos 5",
  },
  {
    seedKey: "socio/pix-qrcode.webp",
    baseStorageKey: "socio/pix-qrcode",
    folder: "socio",
    sourceRelativePath: "site/src/assets/images/socio/pix-qrcode.jpg",
    altDefault: "QR Code Pix da Missão Servos do Espírito Santo",
  },
];

export function inspectSiteAsset(
  repoRoot: string,
  entry: SiteAssetMapping,
): InspectedSiteAsset {
  const absolutePath = path.resolve(repoRoot, entry.sourceRelativePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Arquivo local não encontrado: ${entry.sourceRelativePath}`);
  }

  const stat = fs.statSync(absolutePath);
  const fd = fs.openSync(absolutePath, "r");
  const headLength = Math.min(stat.size, 65_536);
  const headBuffer = Buffer.alloc(headLength);
  try {
    fs.readSync(fd, headBuffer, 0, headLength, 0);
  } finally {
    fs.closeSync(fd);
  }

  const inspected = inspectMediaBuffer(new Uint8Array(headBuffer));
  if (!inspected) {
    throw new Error(
      `Assinatura binária inválida para ${entry.sourceRelativePath}.`,
    );
  }

  const ext = extensionForMime(inspected.mimeType);
  return {
    ...entry,
    absolutePath,
    storageKey: `${entry.baseStorageKey}.${ext}`,
    kind: inspected.kind,
    mimeType: inspected.mimeType,
    sizeBytes: stat.size,
    width: inspected.width,
    height: inspected.height,
  };
}

function findReplacementForUrl(
  rawUrl: string,
  replacements: ReadonlyMap<string, MediaUrlReplacement>,
): MediaUrlReplacement | undefined {
  for (const [key, replacement] of replacements.entries()) {
    if (rawUrl.endsWith(`/${key}`) || rawUrl === key) {
      return replacement;
    }
  }
  return undefined;
}

export function rewriteBlockMediaUrls(
  value: unknown,
  replacements: ReadonlyMap<string, MediaUrlReplacement>,
): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => rewriteBlockMediaUrls(item, replacements));
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const record = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    out[k] = rewriteBlockMediaUrls(v, replacements);
  }

  const src = record.src;
  if (typeof src === "string") {
    const match = findReplacementForUrl(src, replacements);
    if (match) {
      out.src = match.url;
      if (record.type !== "video") {
        if (match.width && match.width > 0) out.width = match.width;
        if (match.height && match.height > 0) out.height = match.height;
      }
    }
  }

  return out;
}
