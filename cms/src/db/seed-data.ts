import {
  BOOTSTRAP_SCHEMA_VERSION,
  PublicBootstrapSchema,
  type PageKey,
  type PublicAdSlot,
  type PublicBootstrap,
} from "@missao-servos/contracts";

export const DEFAULT_MEDIA_BASE_URL = "https://media.servosdoespiritosanto.com";
export const SEED_OWNER_ID = "10000000-0000-4000-8000-000000000001";

export interface SeedMediaAsset {
  id: string;
  storageKey: string;
  publicUrl: string;
  folder:
    | "home"
    | "sobre"
    | "fundacao"
    | "caminho"
    | "hallel"
    | "chacara"
    | "socio"
    | "contato"
    | "ads"
    | "eventos"
    | "brand";
  kind: "image" | "video";
  mimeType:
    | "image/jpeg"
    | "image/png"
    | "image/webp"
    | "image/avif"
    | "video/mp4";
  sizeBytes: number;
  width: number;
  height: number;
  durationMs: number | null;
  altDefault: string;
  status: "ready";
}

export interface SeedAdSlotRecord {
  id: string;
  pageKey: "home" | "sobre" | "eventos" | "global";
  label: string;
  format: "leaderboard" | "wide" | "portrait" | "rect" | "square";
  isVisible: boolean;
  mediaId: string;
  alt: string;
  ariaLabel: string;
  href: string;
  external: boolean;
  objectPosition: string;
}

export interface SeedContentBlockRecord {
  pageKey: PageKey;
  blockKey: string;
  schemaVersion: number;
  data: Record<string, unknown>;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function mediaUrl(baseUrl: string, storageKey: string): string {
  return `${normalizeBaseUrl(baseUrl)}/${storageKey}`;
}

export function buildSeedMediaAssets(
  mediaBaseUrl: string = DEFAULT_MEDIA_BASE_URL,
): SeedMediaAsset[] {
  const base = normalizeBaseUrl(mediaBaseUrl);
  const items: Omit<SeedMediaAsset, "publicUrl" | "status" | "durationMs">[] = [
    {
      id: "20000000-0000-4000-8000-000000000001",
      storageKey: "ads/retiro-locacao.webp",
      folder: "ads",
      kind: "image",
      mimeType: "image/webp",
      sizeBytes: 180_000,
      width: 1200,
      height: 400,
      altDefault: "Chácara São José — Faça o seu retiro conosco",
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      storageKey: "ads/semana-jovem.webp",
      folder: "ads",
      kind: "image",
      mimeType: "image/webp",
      sizeBytes: 190_000,
      width: 1080,
      height: 1350,
      altDefault: "Semana Jovem — Comunidade Missão Servos do Espírito Santo",
    },
    {
      id: "20000000-0000-4000-8000-000000000003",
      storageKey: "ads/duplo-hallel.webp",
      folder: "ads",
      kind: "image",
      mimeType: "image/webp",
      sizeBytes: 165_000,
      width: 1200,
      height: 400,
      altDefault: "Acampamento Hallel — Missão Servos",
    },
    {
      id: "20000000-0000-4000-8000-000000000004",
      storageKey: "ads/vida-fraterna.webp",
      folder: "ads",
      kind: "image",
      mimeType: "image/webp",
      sizeBytes: 175_000,
      width: 1200,
      height: 400,
      altDefault: "Vida Fraterna — Comunidade Missão Servos do Espírito Santo",
    },
  ];

  return items.map((item) => ({
    ...item,
    publicUrl: mediaUrl(base, item.storageKey),
    durationMs: null,
    status: "ready" as const,
  }));
}

export function buildSeedAdSlots(): SeedAdSlotRecord[] {
  return [
    {
      id: "ad-leaderboard-retiros",
      pageKey: "home",
      label: "Faixa Retiros na Chácara",
      format: "leaderboard",
      isVisible: true,
      mediaId: "20000000-0000-4000-8000-000000000001",
      alt: "Chácara São José — Faça o seu retiro conosco",
      ariaLabel: "Conhecer a Chácara São José para retiros",
      href: "/cessao.html",
      external: false,
      objectPosition: "center center",
    },
    {
      id: "ad-portrait-semana-jovem",
      pageKey: "home",
      label: "Cartaz Lateral Semana Jovem",
      format: "portrait",
      isVisible: true,
      mediaId: "20000000-0000-4000-8000-000000000002",
      alt: "Semana Jovem — Comunidade Missão Servos do Espírito Santo",
      ariaLabel: "Ver agenda da Semana Jovem e próximos eventos",
      href: "/eventos.html",
      external: false,
      objectPosition: "center center",
    },
    {
      id: "ad-frentes-hallel",
      pageKey: "home",
      label: "Faixa Frentes Hallel",
      format: "leaderboard",
      isVisible: true,
      mediaId: "20000000-0000-4000-8000-000000000003",
      alt: "Acampamento Hallel — Missão Servos",
      ariaLabel: "Acessar página do Acampamento Hallel",
      href: "/hallel.html",
      external: false,
      objectPosition: "center center",
    },
    {
      id: "ad-closing-www",
      pageKey: "home",
      label: "Faixa Fechamento Vida Fraterna",
      format: "leaderboard",
      isVisible: true,
      mediaId: "20000000-0000-4000-8000-000000000004",
      alt: "Vida Fraterna — Comunidade Missão Servos do Espírito Santo",
      ariaLabel: "Conheça a Missão Servos e seja um benfeitor",
      href: "/socio.html",
      external: false,
      objectPosition: "center center",
    },
  ];
}

export function buildSeedBootstrap(
  mediaBaseUrl: string = DEFAULT_MEDIA_BASE_URL,
): PublicBootstrap {
  const base = normalizeBaseUrl(mediaBaseUrl);
  const img = (key: string, width = 1600, height = 900) => ({
    src: mediaUrl(base, key),
    width,
    height,
  });

  const mediaAssets = buildSeedMediaAssets(base);
  const mediaById = new Map(mediaAssets.map((item) => [item.id, item]));
  const ads: PublicAdSlot[] = buildSeedAdSlots().map((slot) => {
    const asset = mediaById.get(slot.mediaId);
    if (!asset) {
      throw new Error(`Missing seed media asset for slot ${slot.id}`);
    }
    return {
      id: slot.id,
      format: slot.format,
      visible: slot.isVisible,
      media: {
        src: asset.publicUrl,
        width: asset.width,
        height: asset.height,
      },
      alt: slot.alt,
      ariaLabel: slot.ariaLabel,
      href: slot.href,
      external: slot.external,
      objectPosition: slot.objectPosition,
    };
  });

  const candidate: PublicBootstrap = {
    schemaVersion: BOOTSTRAP_SCHEMA_VERSION,
    generatedAt: "2026-12-21T16:00:00.000Z",
    blocks: {
      site: {
        global: {
          name: "Missão Servos do Espírito Santo",
          shortName: "Missão Servos",
          brandMark: "mises.",
          tagline:
            "Anunciar o evangelho com alegria para que Cristo seja tudo em todos.",
          motto: "Deus provê Deus Proverá.",
          defaultDescription:
            "Conheça a Missão Servos do Espírito Santo, sua história, frentes de evangelização, eventos e formas de participar.",
          defaultOgImage: "/media/og/og-banner.jpg",
          favicon: "/media/og/favicon.png",
          contact: {
            whatsappNumber: "(65) 99223-7716",
            whatsappUrl: "https://wa.me/5565992237716",
            email: "missaoservosdoespiritosanto@gmail.com",
            addressTitle: "Chácara São José - Santana",
            addressCity: "Nossa Senhora do Livramento - MT",
            addressShortCity: "N. S. do Livramento - MT",
            mapsUrl:
              "https://google.com/maps/place/Miss%C3%A3o+Servos+do+Esp%C3%ADrito+Santo/@-15.7810688,-56.3707904,28104m",
            mapsShortUrl: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
          },
          socialLinks: [
            {
              href: "https://www.instagram.com/missaoservosdoespiritosanto/",
              icon: "fa-brands fa-instagram",
              label: "Instagram",
              className: "instagram",
            },
            {
              href: "https://www.facebook.com/missaoservosdoespiritosanto",
              icon: "fa-brands fa-facebook-f",
              label: "Facebook",
              className: "facebook",
            },
            {
              href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
              icon: "fa-brands fa-youtube",
              label: "YouTube",
              className: "youtube",
            },
            {
              href: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
              icon: "fa-solid fa-location-dot",
              label: "Nossa Casa",
              className: "location",
            },
          ],
        },
        navigation: {
          headerNavLeft: [
            { type: "link", key: "index", label: "Início", href: "/" },
            {
              type: "dropdown",
              id: "nav-missao",
              label: "A Missão",
              keys: ["sobre", "fundacao"],
              items: [
                {
                  key: "sobre",
                  label: "Quem Somos e Carisma",
                  description: "Nossa essência, caminho vocacional e pertenças",
                  href: "/sobre.html",
                },
                {
                  key: "fundacao",
                  label: "Fundação e Fundadores",
                  description: "A história e a origem da Missão Servos",
                  href: "/fundacao.html",
                },
              ],
            },
            {
              type: "dropdown",
              id: "nav-frentes",
              label: "Frentes e Espaços",
              keys: ["caminho", "hallel", "cessao"],
              items: [
                {
                  key: "caminho",
                  label: "Caminho de São José",
                  description: "Retiro itinerante de 56 km e 3 dias de fé",
                  href: "/caminho.html",
                },
                {
                  key: "hallel",
                  label: "Hallel",
                  description:
                    "Acampamento jovem de música, adoração e resgate",
                  href: "/hallel.html",
                },
                {
                  key: "cessao",
                  label: "Chácara e Retiros",
                  description:
                    "Estrutura completa para retiros de paróquias e grupos",
                  href: "/cessao.html",
                },
              ],
            },
          ],
          headerNavRight: [
            {
              type: "link",
              key: "eventos",
              label: "Eventos",
              href: "/eventos.html",
            },
            {
              type: "link",
              key: "contato",
              label: "Contato",
              href: "/contato.html",
            },
          ],
          headerCta: {
            key: "socio",
            label: "Ajude a Obra",
            href: "/socio.html",
          },
          footerColumns: [
            {
              title: "A Missão",
              links: [
                { label: "Quem Somos", href: "/sobre.html" },
                { label: "Carisma", href: "/sobre.html#carisma" },
                { label: "Fundação e Fundadores", href: "/fundacao.html" },
              ],
            },
            {
              title: "Frentes e Serviços",
              links: [
                { label: "Caminho de São José", href: "/caminho.html" },
                { label: "Hallel", href: "/hallel.html" },
                { label: "Chácara para Retiros", href: "/cessao.html" },
                { label: "Agenda e Eventos", href: "/eventos.html" },
              ],
            },
            {
              title: "Participe e Contato",
              links: [
                { label: "Seja Benfeitor", href: "/socio.html" },
                { label: "Fale Conosco", href: "/contato.html" },
                {
                  label: "(65) 99223-7716",
                  href: "https://wa.me/5565992237716",
                  external: true,
                },
                {
                  label: "missaoservosdoespiritosanto@gmail.com",
                  href: "mailto:missaoservosdoespiritosanto@gmail.com",
                },
              ],
            },
          ],
        },
      },
      home: {
        carousel: {
          slides: [
            {
              id: "banner-principal",
              image: img("home/banner-principal.webp", 1920, 1080),
              alt: "Banner principal da Missão Servos",
            },
            {
              id: "novidades-missao",
              image: img("home/post-pent.webp", 1920, 1080),
              alt: "Novidades da Missão Servos",
            },
            {
              id: "hallel-2026",
              image: img("hallel/hallel-2026-poster.webp", 1920, 1080),
              alt: "Hallel 2026",
              href: "/hallel.html",
            },
          ],
        },
        hero_showcase: {
          mainCard: {
            id: "hero-caminho",
            title: "CAMINHO DE SÃO JOSÉ",
            subtitle: "RETIRO",
            image: img("home/caminho-ref-bg.webp", 1200, 900),
            alt: "Peregrinos em momento de abraço no Caminho de São José",
            objectPosition: "center 24%",
            slides: [
              {
                image: img("home/caminho-ref-bg.webp", 1200, 900),
                alt: "Peregrinos em momento de abraço no Caminho de São José",
                objectPosition: "center 24%",
              },
              {
                image: img("home/caminho-destaque.webp", 1200, 900),
                alt: "Caminhada dos peregrinos rumo ao Vale de São José",
                objectPosition: "center 26%",
              },
              {
                image: img("caminho/cap-02-trajeto.webp", 1200, 900),
                alt: "Estrada e oração ao longo do trajeto do Caminho de São José",
                objectPosition: "center 30%",
              },
              {
                image: img("caminho/album-04.webp", 1200, 900),
                alt: "Peregrinos reunidos em momento de fé no Caminho de São José",
                objectPosition: "center 28%",
              },
            ],
            href: "/caminho.html",
            ariaLabel: "Ir para Caminho de São José — Retiro",
          },
          stackedCards: [
            {
              id: "hero-vida-missao",
              title: "COMO É A VIDA NA MISSÃO?",
              subtitle: "DIA A DIA",
              image: img("home/vida-missao.webp", 1200, 900),
              alt: "Dia a dia dos missionários na casa de missão",
              objectPosition: "center 20%",
              href: "https://www.instagram.com/stories/highlights/17958444134217497/",
              external: true,
              ariaLabel: "Como é a vida na missão? — Dia a dia",
            },
            {
              id: "hero-missionarios",
              title: "CONHEÇA OS MISSIONÁRIOS",
              subtitle: "QUEM SOMOS?",
              image: img("home/missionarios-veteranos.webp", 1200, 900),
              alt: "Missionários da Missão Servos do Espírito Santo",
              objectPosition: "center 22%",
              href: "https://www.instagram.com/p/DSNX-UqgKSB/",
              external: true,
              ariaLabel: "Conheça os missionários — Quem Somos?",
            },
          ],
        },
        frentes: {
          sectionTitle: "Nossas Frentes",
          leadArticle: {
            id: "journal-aonde-mandar",
            title:
              "Aonde mandar eu irei: evangelização no dia a dia da missão",
            summary:
              "Os grupos de oração, retiros, visitas às casas e projetos com crianças e adultos nascem do mandato do Evangelho e seguem abertos a quem busca acolhida.",
            image: img("home/grupo-oracao.webp", 1600, 900),
            alt: "Grupo de oração da Missão Servos",
            objectPosition: "center 25%",
            href: "https://www.instagram.com/missaoservosdoespiritosanto/",
            external: true,
          },
          articles: [
            {
              id: "journal-hallel",
              title: "Hallel: juventude em encontro vivo com Deus",
              meta: "Acampamento jovem",
              image: img("home/fogueirahallel.webp", 1200, 900),
              alt: "Fogueira e juventude reunida no Hallel",
              objectPosition: "center 35%",
              href: "/hallel.html",
            },
            {
              id: "journal-caminho",
              title: "Caminho de São José: três dias de peregrinação",
              meta: "Retiro itinerante",
              image: img("home/caminho-card.webp", 1200, 900),
              alt: "Peregrinação do Caminho de São José",
              objectPosition: "center 30%",
              href: "/caminho.html",
            },
          ],
        },
        boletim: {
          sectionTitle: "Boletim da Missão",
          items: [
            {
              id: "boletim-hallel",
              title: "Acampamento Hallel",
              tag: "Juventude",
              href: "/hallel.html",
            },
            {
              id: "boletim-chacara",
              title: "Chácara São José",
              tag: "Retiros",
              href: "/cessao.html",
            },
            {
              id: "boletim-vocacional",
              title: "Carisma e vocação",
              tag: "A Missão",
              href: "/sobre.html",
            },
            {
              id: "boletim-agenda",
              title: "Agenda de eventos",
              tag: "Agenda",
              href: "/eventos.html",
            },
          ],
        },
        programacao: {
          sectionTitle: "Programação e Casa",
          items: [
            {
              id: "sched-bom-dia",
              when: "",
              title: "Bom dia com São José",
              href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
              external: true,
            },
            {
              id: "sched-terco",
              when: "",
              title: "Terço das Famílias",
              href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
              external: true,
            },
            {
              id: "sched-grupo",
              when: "",
              title: "Grupo de Oração",
              href: "https://www.instagram.com/missaoservosdoespiritosanto/",
              external: true,
            },
          ],
        },
        digital: {
          sectionTitle: "Continente Digital",
          leadArticle: {
            id: "journal-continente-digital",
            title: "O continente digital tem sede de Deus.",
            summary:
              "Através das telas, entramos em lares onde os pés não conseguem chegar — levando oração diária, formação e a presença da comunidade a famílias inteiras.",
            image: img("home/live-bastidores.webp", 1600, 900),
            alt: "Bastidores das transmissões ao vivo da Missão Servos",
            objectPosition: "center 20%",
            href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
            external: true,
          },
          stats: [
            {
              value: "20",
              numericTarget: 20,
              suffix: "k+",
              label: "Almas alcançadas",
            },
            {
              value: "10",
              numericTarget: 10,
              suffix: "M+",
              label: "Visualizações",
            },
            {
              value: "5",
              numericTarget: 5,
              suffix: "+",
              label: "Países",
            },
          ],
          channels: {
            youtubeHref:
              "https://www.youtube.com/c/missaoservosdoespiritosanto",
            youtubeLabel: "Assistir no YouTube",
            facebookHref:
              "https://www.facebook.com/missaoservosdoespiritosanto/reels/",
            facebookLabel: "Bastidores no Facebook",
          },
        },
        lives: {
          sectionTitle: "Transmissões",
          cards: [
            {
              id: "live-bom-dia",
              title: "Bom dia com São José",
              meta: "Live de oração matinal",
              image: img("home/live-bom-dia.webp", 1280, 720),
              alt: "Live de Oração Bom dia com São José",
              href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
              external: true,
            },
            {
              id: "live-terco",
              title: "Terço das Famílias",
              meta: "Aos sábados · 6h",
              image: img("home/live-terco.webp", 1280, 720),
              alt: "Transmissão do Terço das Famílias",
              href: "https://www.youtube.com/c/Miss%C3%A3oServosdoEsp%C3%ADritoSanto/streams",
              external: true,
            },
            {
              id: "live-aniversario",
              title: "XIII Aniversário",
              meta: "Transmissão especial",
              image: img("home/live-especial.webp", 1280, 720),
              alt: "Live Especial XIII Aniversário da Missão Servos",
              href: "https://www.youtube.com/watch?v=bMxbhSoSlBM",
              external: true,
            },
          ],
        },
        carisma: {
          sectionTitle: "Carisma e Formas de Vida",
          sectionLinkLabel: "Conhecer a Missão",
          sectionLinkHref: "/sobre.html",
          cards: [
            {
              id: "charism-comunidade-vida",
              title: "COMUNIDADE DE VIDA",
              subtitle: "",
              image: img("home/vidabanner.webp", 1200, 900),
              alt: "Consagrados da Comunidade de Vida",
              objectPosition: "center 22%",
              href: "/sobre.html",
              ariaLabel: "Comunidade de Vida",
            },
            {
              id: "charism-terceiro-elo",
              title: "3º ELO",
              subtitle: "",
              image: img("home/3elobanner.webp", 1200, 900),
              alt: "Membros do Terceiro Elo",
              objectPosition: "center 20%",
              href: "/sobre.html",
              ariaLabel: "3º Elo",
            },
            {
              id: "charism-amigos-comunidade",
              title: "AMIGOS DA COMUNIDADE",
              subtitle: "",
              image: img("sobre/amigos-comunidade.webp", 1200, 900),
              alt: "Amigos da Comunidade",
              objectPosition: "center 22%",
              href: "/sobre.html",
              ariaLabel: "Amigos da Comunidade",
            },
          ],
        },
        sustente: {
          title: "Sustente a missão com sua generosidade.",
          text: "A missão se faz com os pés dos que partem, com a oração dos que ficam e com as mãos dos que contribuem.",
          note: "Contribuição mensal ou pontual via PIX, destinada à casa de missão e às frentes de evangelização.",
          image: img("socio/missao-04.webp", 1200, 900),
          imageAlt: "Missionárias em visita e acolhida com a imagem de São José",
          cta: {
            label: "Quero ser um Benfeitor",
            href: "/socio.html",
          },
        },
        citacao: {
          opening:
            '"É a salvação dos homens que está em causa; é a beleza da Revelação que ela representa...',
          middle:
            "Ela é capaz, por si mesma, de suscitar a fé, uma fé que se apoia na potência de Deus.",
          highlight: "Enfim, ela é a Verdade.",
          closing:
            'Por isso, bem merece que o apóstolo lhe consagre todo o seu tempo, todas as suas energias e lhe sacrifique, se for necessário, a sua própria vida."',
          cite: "— Evangelii Nuntiandi, 5",
        },
      },
      sobre: {
        hero: {
          kicker: "Nossa Essência",
          title: "Anunciar a Palavra de Deus com ardor missionário.",
          descriptionLines: [
            "Sede em Nossa Senhora do Livramento - MT.",
            "Na oração, na vida fraterna e na missionariedade, buscamos a conversão do coração.",
          ],
          image: img("sobre/hero-missionarios.webp", 1600, 900),
          imageAlt: "Missionários da Missão Servos",
          stats: [
            { value: "15", label: "Anos" },
            { value: "MT", label: "Sede" },
            { value: "50+", label: "Missionários" },
          ],
        },
        mosaico: {
          carisma: { label: "Carisma", headline: "" },
          missao: { label: "Missão", text: "" },
          profeciaLabel: "Profecia da Comunidade",
          profecia:
            "“Preparai vossas mochilas, levantai vossos acampamentos, tomai meu estandarte em vossas mãos e ide para onde Eu vos mostrar, coisas impossíveis lhe serão apresentadas, não tenhais medo, Eu irei à vossa frente.”",
        },
        video: {
          embedUrl:
            "https://www.youtube-nocookie.com/embed/bIb8OMp-otQ?rel=0&modestbranding=1",
          title: "Vídeo Institucional Missão Servos",
        },
        vocacional: {
          title: "Caminho Vocacional",
          subtitle: "Como fazer parte desta obra de Deus?",
          steps: [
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
          ],
        },
        pertencas: {
          kicker: "Nossas Formas de Vida",
          title: "Pertenças",
          cards: [
            {
              id: "comunidade-vida",
              badge: "",
              title: "Comunidade de Vida",
              subtitle: "Deixam tudo para anunciar o Tudo.",
              paragraphs: [
                "São consagrados que, chamados por Deus, deixam suas casas, trabalhos e planos pessoais para viverem exclusivamente da Providência Divina na Casa de Missão.",
                "Dedicam 24 horas do seu dia à evangelização, à oração comunitária e ao serviço aos irmãos, sendo o rosto visível do Carisma em tempo integral.",
              ],
              theme: "dark",
              image: img("home/vidabanner.webp", 1200, 900),
              alt: "Consagrados da Comunidade de Vida",
            },
            {
              id: "terceiro-elo",
              badge: "",
              title: "3º Elo",
              subtitle: "No mundo, mas não do mundo.",
              paragraphs: [
                "São homens e mulheres, jovens e casais que, sem deixar suas famílias ou trabalhos seculares, bebem da espiritualidade da Comunidade.",
                "Têm o compromisso de viver o Carisma em seus lares e ambientes profissionais, sendo fermento na massa e levando o anúncio a lugares onde a vida consagrada não chega.",
              ],
              theme: "light",
              image: img("home/3elobanner.webp", 1200, 900),
              alt: "Membros do Terceiro Elo",
            },
            {
              id: "amigos-comunidade",
              badge: "",
              title: "Amigos da Comunidade",
              subtitle: "Braços que sustentam a missão.",
              paragraphs: [
                "São amigos que caminham juntamente com a comunidade, contribuindo com o tempo, financeiramente ou através do trabalho em missões específicas ou no cotidiano.",
                "São anjos enviados por Deus e, muitas vezes, as próprias mãos da Providência que chegam para tornar a obra possível.",
              ],
              theme: "dark",
              image: img("sobre/amigos-comunidade.webp", 1200, 900),
              alt: "Amigos da Comunidade",
            },
          ],
        },
        cta: {
          id: "sobre-vocacional-cta",
          badge: "Vocacional",
          title: "ONDE DEUS",
          highlight: "TE QUER?",
          description:
            "Não tenha medo de dar o seu Sim. A felicidade que você procura está na vontade de Deus.",
          image: img("sobre/vocacional-banner.webp", 1600, 900),
          alt: "Chamado Vocacional",
          cta: {
            label: "Quero Discernir meu Chamado",
            href: "/contato.html",
            variant: "yellow",
          },
        },
      },
      fundacao: {
        abertura: {
          title: "A Fundação",
          subtitle: "A história e a origem da Missão Servos do Espírito Santo.",
          leadPrefix: "A Missão",
          leadRest:
            "nasceu de um “sim” improvável. Um pequeno vaso que parecia não comportar tamanha graça, mas que se deixou moldar pelo Oleiro.",
          secondParagraph:
            "Tudo começou com reuniões simples, orações em casas e um ardor que não cabia no peito. O Carisma foi se desenhando não em papéis, mas na vida ofertada daqueles que acreditaram primeiro.",
          statement:
            "“Não é obra humana, mas um sonho de Deus que atravessa gerações.”",
          statementCite: "Missão Servos do Espírito Santo",
        },
        fundadores: {
          title: "Fundadores",
          subtitle: "As vidas ofertadas que deram forma ao Carisma.",
          items: [
            {
              id: "robson-mialho",
              role: "Fundador",
              name: "Robson Mialho",
              quote: "“Um pequeno vaso que parece não comportar tamanha graça.”",
              theme: "yellow",
              image: img("fundacao/robson-mialho.webp", 800, 800),
              alt: "Robson Mialho",
            },
            {
              id: "irany-cruz",
              role: "Cofundadora",
              name: "Irany Cruz",
              quote: "“Ajuda adequada nos momentos de decisão. O sim materno.”",
              theme: "white",
              image: img("fundacao/irany-cruz.webp", 800, 800),
              alt: "Irany Cruz",
            },
            {
              id: "dona-cila",
              role: "Cofundadora",
              name: "Dona Cila",
              quote:
                "“O silêncio da intercessão de uma mulher doada a Deus.”",
              theme: "black",
              image: img("fundacao/dona-cila.webp", 800, 800),
              alt: "Dona Cila",
            },
          ],
        },
        cta: {
          id: "fundacao-sobre-cta",
          badge: "",
          title: "CONHEÇA NOSSA ESSÊNCIA",
          description:
            "Descubra o Carisma, o Caminho Vocacional e as formas de pertença da Missão Servos.",
          image: img("home/missionarios-veteranos.webp", 1600, 900),
          alt: "Missionários da Missão Servos reunidos em fraternidade",
          cta: {
            label: "Quem Somos",
            href: "/sobre.html",
            variant: "yellow",
          },
          secondaryCta: {
            label: "Seja um Benfeitor",
            href: "/socio.html",
            variant: "outline-white",
          },
        },
      },
      caminho: {
        hero: {
          label: "Retiro Itinerante",
          titleLine1: "Caminho de",
          titleStroke: "São José",
          image: img("caminho/hero-estrada.webp", 1600, 900),
          imageAlt: "Estrada do Caminho de São José",
          imageObjectPosition: "center 86%",
        },
        stats: {
          items: [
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
          ],
        },
        capitulos: {
          items: [
            {
              id: "partida",
              title: "A Partida",
              text: "Tudo começa na Chácara São José. É o momento de deixar o conforto para trás. Entregamos nossas malas e ficamos apenas com o essencial, confiando que a Providência nos guiará.",
              align: "left",
              image: img("caminho/cap-01-partida.webp", 1200, 900),
              alt: "Peregrino iniciando o Caminho de São José",
              objectPosition: "center 38%",
            },
            {
              id: "trajeto",
              title: "O Trajeto",
              text: "Não é apenas andar. É rezar com os pés. O silêncio é obrigatório para ouvirmos a voz de Deus. A cada passo no asfalto ou na terra, entregamos nossas intenções amarradas no cajado.",
              align: "right",
              image: img("caminho/cap-02-trajeto.webp", 1200, 900),
              alt: "Crucifixo na mão durante a caminhada",
              objectPosition: "center 35%",
            },
            {
              id: "graca",
              title: "A Graça",
              text: "A chegada no Vale de Nossa Senhora Mãe da Divina Providência é o ápice. O cansaço físico dá lugar a uma alegria sobrenatural. É a vitória do espírito sobre a carne.",
              align: "left",
              image: img("caminho/cap-03-graca.webp", 1200, 900),
              alt: "Chegada e celebração no Vale",
              objectPosition: "center 28%",
            },
          ],
        },
        citacao: {
          text: '"Vi claramente que este pai e senhor meu me tirou com maior bem do que eu lhe sabia pedir."',
          author: "— Santa Teresa D'Ávila",
        },
        album: {
          items: [
            {
              id: "album-3",
              image: img("caminho/album-03.webp", 1600, 1066),
              alt: "Abraço entre peregrinos no Caminho de São José",
              row: "top",
              orientation: "landscape",
            },
            {
              id: "album-2",
              image: img("caminho/album-02.webp", 1066, 1600),
              alt: "Cajados com fitas e intenções no Caminho",
              row: "top",
              orientation: "portrait",
            },
            {
              id: "album-4",
              image: img("caminho/album-04.webp", 1066, 1600),
              alt: "Peregrinos sorrindo com cajado na estrada",
              row: "top",
              orientation: "portrait",
            },
            {
              id: "album-1",
              image: img("caminho/album-01.webp", 1066, 1600),
              alt: "Peregrinos reunidos durante pregação no Caminho",
              row: "bottom",
              orientation: "portrait",
            },
            {
              id: "album-6",
              image: img("caminho/album-06.webp", 1066, 1600),
              alt: "Religiosos celebrando durante o Caminho de São José",
              row: "bottom",
              orientation: "portrait",
            },
            {
              id: "album-5",
              image: img("caminho/album-05.webp", 1600, 1066),
              alt: "Peregrino carregando a cruz na caminhada",
              row: "bottom",
              orientation: "landscape",
            },
          ],
        },
        cta: {
          title: "Quer viver o Caminho de São José?",
          description:
            "Fale com nossa equipe para saber sobre as próximas edições, datas e orientações.",
          buttonLabel: "Saiba mais",
          href: "https://wa.me/5565992237716?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20Caminho%20de%20S%C3%A3o%20Jos%C3%A9.",
          external: true,
        },
      },
      hallel: {
        hero: {
          metaTitle: "Hallel 2026 | Missão Servos",
          metaDescription:
            "Três dias de acampamento, música e adoração. Chácara São José, Nossa Senhora do Livramento — MT.",
          srTitle: "Hallel — Missão Servos",
          bannerImage: img("hallel/hhh.webp", 1600, 900),
          bannerAlt: "Jovens em abraço e oração no Hallel",
        },
        frases: {
          opening: {
            quote:
              "“Jovens de todos os continentes, não tenhais medo de ser os santos do novo milênio!”",
            author: "São João Paulo II",
          },
          closing: {
            quote: "Não é só um evento. É um resgate.",
          },
        },
        galeria: {
          items: [
            {
              type: "image",
              id: "louvor",
              row: "top",
              ariaLabel: "Abrir foto: Louvor no Hallel",
              objectPosition: "center 65%",
              image: img("hallel/hallel-palco.webp", 1200, 900),
              alt: "Juventude reunida com mãos erguidas no louvor do Hallel",
            },
            {
              type: "video",
              id: "lual",
              row: "top",
              ariaLabel: "Abrir vídeo: Lual no Hallel",
              src: mediaUrl(base, "hallel/hallel-lual.mp4"),
              poster: img("home/fogueirahallel.webp", 1200, 900),
              alt: "Vídeo do lual ao redor da fogueira no Hallel",
            },
            {
              type: "image",
              id: "adoracao",
              row: "middle",
              ariaLabel: "Abrir foto: Adoração diante da cruz",
              objectPosition: "center 20%",
              image: img("hallel/cruz.webp", 1200, 900),
              alt: "Jovens com as mãos estendidas em direção à cruz",
            },
            {
              type: "image",
              id: "resgate",
              row: "middle",
              ariaLabel: "Abrir foto: Abraço fraterno no Hallel",
              objectPosition: "center 18%",
              image: img("hallel/abraco-1.webp", 1200, 900),
              alt: "Abraço fraterno durante o acampamento Hallel",
            },
            {
              type: "image",
              id: "recomeco",
              row: "middle",
              ariaLabel: "Abrir foto: Momento de oração no Hallel",
              objectPosition: "center 18%",
              image: img("hallel/abraco-2.webp", 1200, 900),
              alt: "Duas jovens em abraço durante momento de oração",
            },
            {
              type: "video",
              id: "encontro",
              row: "bottom",
              ariaLabel: "Abrir vídeo: Encontro no Hallel",
              src: mediaUrl(base, "hallel/hallel-encontro.mp4"),
              poster: img("hallel/hallel-palco.webp", 1200, 900),
              alt: "Vídeo dos momentos de encontro no Hallel",
            },
            {
              type: "image",
              id: "fogueira",
              row: "bottom",
              ariaLabel: "Abrir foto: Fogueira no acampamento",
              objectPosition: "center center",
              image: img("home/fogueirahallel.webp", 1200, 900),
              alt: "Jovens ao redor da fogueira à noite",
            },
          ],
        },
        cta: {
          title: "Faça parte da próxima edição.",
          description:
            "Datas, lista do que levar e inscrições diretamente com nossa equipe pelo WhatsApp.",
          buttonLabel: "CONSULTAR INSCRIÇÕES",
          href: "https://wa.me/5565992237716?text=Ol%C3%A1%2C%20gostaria%20de%20informa%C3%A7%C3%B5es%20sobre%20as%20inscri%C3%A7%C3%B5es%20do%20Hallel.",
          external: true,
        },
      },
      cessao: {
        hero: {
          title: "Faça o seu retiro na Missão.",
          description:
            "A Chácara São José, em Nossa Senhora do Livramento - MT, acolhe retiros espirituais, formações e encontros comunitários em um ambiente de silêncio, oração e convivência fraterna.",
          quote:
            "“O fruto do amor é o serviço, que é a evangelização em ação.”",
          cite: "Santa Teresa de Calcutá",
          image: img("chacara/sao-jose-bizantino.webp", 1200, 900),
          imageAlt:
            "Ilustração bizantina de São José com a área de retiros da Chácara São José",
          ctaLabel: "Consultar Valores",
          ctaHref: "https://wa.me/5565992237716",
          secondaryCtaLabel: "Ver Fotos",
          secondaryCtaHref: "#galeria",
        },
        estrutura: {
          title: "Estrutura Completa",
          subtitle: "Tudo o que o seu retiro precisa em um só lugar.",
          description:
            "Nossa chácara em Nossa Senhora do Livramento foi pensada para acolher com conforto e praticidade. Dispomos de refeitório, capela com Santíssimo, auditório para pregações e amplas áreas ao ar livre para convivência e dinâmicas.",
          specs: [
            {
              title: "Capela com Santíssimo",
              detail:
                "Espaço reservado para missas, adoração e momentos de oração.",
            },
            {
              title: "Alojamentos com beliches",
              detail:
                "Acomodações coletivas estruturadas para até 80 participantes.",
            },
            {
              title: "Cozinha e Refeitório",
              detail:
                "Fogões industriais, freezers, utensílios e salão amplo para refeições.",
            },
            {
              title: "Auditório e Área Externa",
              detail:
                "Ambiente coberto para pregações, bosque e área para dinâmicas.",
            },
          ],
          image: img("chacara/igreja-lado-2.webp", 1200, 900),
          imageAlt: "Vista externa da Capela na Chácara São José",
        },
        galeria: {
          title: "Conheça Cada Detalhe",
          subtitle:
            "Explore a capela, os alojamentos, o refeitório e as áreas externas da chácara.",
          items: [
            {
              type: "image",
              id: "capela-lado",
              category: "capela",
              image: img("chacara/igreja-lado-2.webp", 1200, 900),
              alt: "Igreja Lado",
              label: "Nossa Capela",
            },
            {
              type: "image",
              id: "nossa-senhora",
              category: "capela",
              image: img("chacara/nossa-senhora.webp", 1200, 900),
              alt: "Nossa Senhora",
              label: "Nossa Senhora",
            },
            {
              type: "video",
              id: "video-igreja",
              category: "capela",
              src: mediaUrl(base, "chacara/chacara-igreja.mp4"),
              label: "A Igreja",
            },
            {
              type: "image",
              id: "refeitorio",
              category: "refeitorio",
              image: img("chacara/refeitorio.webp", 1200, 900),
              alt: "Refeitório",
              label: "Nosso Refeitório",
            },
            {
              type: "image",
              id: "auditorio",
              category: "externa",
              image: img("chacara/auditorio.webp", 1200, 900),
              alt: "Auditório para formações",
              label: "Auditório para Formações",
            },
            {
              type: "image",
              id: "quarto-1",
              category: "alojamento",
              image: img("chacara/quarto-1.webp", 1200, 900),
              alt: "Alojamento coletivo com beliches",
              label: "Alojamento Coletivo",
            },
          ],
        },
        faq: {
          title: "Dúvidas Frequentes",
          subtitle:
            "Informações práticas para planejar e reservar o seu encontro.",
          items: [
            {
              id: "capacidade",
              question: "Qual a capacidade máxima de hospedagem?",
              paragraphs: [
                {
                  segments: [
                    {
                      text: "A chácara possui alojamentos equipados com beliches que comportam até ",
                    },
                    { text: "80", bold: true },
                    { text: " pessoas confortavelmente instaladas." },
                  ],
                },
              ],
            },
            {
              id: "alimentacao",
              question: "A alimentação está inclusa no valor?",
              paragraphs: [
                {
                  segments: [
                    {
                      text: "Disponibilizamos toda a estrutura da cozinha (fogões, panelas grandes, freezers) e o refeitório. Os insumos e a preparação das refeições podem ficar por conta nossa.",
                    },
                  ],
                },
              ],
            },
            {
              id: "passar-dia",
              question: "É possível alugar apenas para passar o dia?",
              paragraphs: [
                {
                  segments: [
                    {
                      text: "Sim! Nossa estrutura também atende encontros de um único dia sem pernoite.",
                    },
                  ],
                },
                {
                  segments: [
                    {
                      text: "Consulte nossos missionários para verificar os valores diferenciados.",
                    },
                  ],
                },
              ],
            },
          ],
        },
        cta: {
          id: "cessao-reservas",
          badge: "",
          title: "ENTRE EM CONTATO COM A MISSÃO",
          description:
            "Chácara São José · Nossa Senhora do Livramento - MT. Estrada de fácil acesso para ônibus e vans.",
          image: img("chacara/estrada-entrada.webp", 1600, 900),
          alt: "Estrada de acesso à Chácara São José",
          cta: {
            label: "Agendar Data",
            href: "https://wa.me/5565992237716",
            external: true,
            variant: "yellow",
          },
          secondaryCta: {
            label: "Ver no Mapa",
            href: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
            external: true,
            variant: "outline-white",
          },
        },
      },
      socio: {
        hero: {
          title: "Seu sim sustenta nossa missão.",
          subtitle:
            "Torne-se um benfeitor e caminhe conosco na obra de evangelização.",
          lead: "Ao se tornar um benfeitor, você assume um compromisso de amor. A missão se faz com os pés dos que partem, com a oração dos que ficam e as mãos dos que contribuem.",
        },
        frutos: {
          slides: [
            {
              id: "socio-1",
              image: img("socio/missao-01.webp", 1600, 900),
              alt: "Frutos da Missão Servos 1",
            },
            {
              id: "socio-2",
              image: img("socio/missao-02.webp", 1600, 900),
              alt: "Frutos da Missão Servos 2",
            },
            {
              id: "socio-3",
              image: img("socio/missao-03.webp", 1600, 900),
              alt: "Frutos da Missão Servos 3",
            },
            {
              id: "socio-4",
              image: img("socio/missao-04.webp", 1600, 900),
              alt: "Frutos da Missão Servos 4",
            },
            {
              id: "socio-5",
              image: img("socio/missao-05.webp", 1600, 900),
              alt: "Frutos da Missão Servos 5",
            },
          ],
        },
        pix: {
          title: "Doação Rápida via PIX",
          description:
            "Use o QR Code ou copie a chave abaixo para contribuir com qualquer valor.",
          keyLabel: "Chave CNPJ",
          keyValue: "20.763.459/0001-54",
          beneficiary: "Favorecido: Missão Servos do Espírito Santo",
          qrImage: img("socio/pix-qrcode.webp", 600, 600),
          qrAlt: "QR Code Pix da Missão Servos do Espírito Santo",
        },
        pilares: {
          title: "O que o seu sim sustenta",
          subtitle: "Cada gesto concreto alcança vidas reais.",
          items: [
            {
              title: "Evangelização e Retiros",
              description:
                "Acolhida de jovens, famílias e comunidades em encontros de oração, formações e experiências profundas com Deus.",
            },
            {
              title: "Casa de Missão",
              description:
                "Manutenção da Chácara São José, da capela e dos espaços comunitários abertos durante todo o ano.",
            },
            {
              title: "Vida Missionária",
              description:
                "Sustento diário daqueles que doam tempo e vida em tempo integral para que o Carisma alcance cada vez mais pessoas.",
            },
          ],
        },
        formulario: {
          title: "Cadastro de Benfeitor",
          subtitle:
            "Preencha seus dados para nossa equipe entrar em contato e caminhar com você nesta missão.",
          action: "https://formsubmit.co/ins.servos@gmail.com",
          nextUrl: "https://servosdoespiritosanto.com",
          subject: "Novo Benfeitor Cadastrado!",
          disclaimer:
            "Os dados deste formulário são enviados pelo serviço FormSubmit à equipe da missão para contato sobre seu cadastro de benfeitor. O envio não realiza uma doação.",
          submitLabel: "Enviar cadastro",
        },
      },
      contato: {
        hero: {
          title: "Fale Conosco",
          subtitle:
            "Dúvidas, informações sobre eventos, retiros ou pedidos de oração.",
        },
        canais: {
          items: [
            {
              id: "whatsapp",
              label: "Atendimento",
              title: "WhatsApp Oficial",
              lines: ["(65) 99223-7716"],
              description:
                "Atendimento direto para dúvidas sobre eventos, retiros, vocacional e pedidos de oração.",
              icon: "fa-brands fa-whatsapp",
              actionLabel: "Iniciar Conversa",
              href: "https://wa.me/5565992237716",
              external: true,
              kind: "link-card",
              variant: "dark",
            },
            {
              id: "email",
              label: "Correspondência",
              title: "E-mail",
              lines: ["missaoservosdoespiritosanto@gmail.com"],
              description:
                "Para correspondência institucional, convites de missão e envio de documentos.",
              icon: "fa-regular fa-envelope",
              actionLabel: "Enviar E-mail",
              href: "mailto:missaoservosdoespiritosanto@gmail.com",
              external: false,
              kind: "link-card",
              variant: "outline",
            },
            {
              id: "localizacao",
              label: "Onde estamos",
              title: "Nossa Casa",
              lines: [
                "Chácara São José - Santana",
                "Nossa Senhora do Livramento - MT",
              ],
              description:
                "Sede da Missão Servos, aberta para encontros comunitários, adoração e retiros.",
              icon: "fa-solid fa-location-dot",
              actionLabel: "Ver no Mapa",
              href: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
              external: true,
              kind: "location-card",
              variant: "outline",
            },
          ],
        },
        boas_vindas: {
          title: "Será um prazer falar com você",
          subtitle: "Atendimento fraterno e direto.",
          description:
            "Entre em contato pelo canal que for mais prático para você. Nossa equipe missionária está à disposição para acolher suas intenções, tirar dúvidas sobre a comunidade e receber você em nossa casa.",
          image: img("home/contato-sao-jose.webp", 1200, 900),
          imageAlt:
            "Ilustração de São José com símbolos de contato da Missão Servos",
        },
        cta: {
          id: "contato-missao-cta",
          badge: "",
          title: "CAMINHE COM A MISSÃO",
          description:
            "Acompanhe os próximos encontros ou torne-se um benfeitor desta obra de Deus.",
          image: img("chacara/capela-interior.webp", 1600, 900),
          alt: "Interior da Capela da Missão Servos",
          cta: {
            label: "Ver Eventos",
            href: "/eventos.html",
            variant: "yellow",
          },
          secondaryCta: {
            label: "Ajude a Obra",
            href: "/socio.html",
            variant: "outline-white",
          },
        },
      },
      eventos: {
        header: {
          metaTitle: "Agenda e Eventos | Missão Servos",
          title: "Eventos e experiências",
          subtitle:
            "Escolha um evento para conhecer melhor, ver detalhes e acompanhar as próximas informações.",
          emptyMessage: "Nenhum evento publicado no momento.",
          emptyCtaLabel: "Fale com a missão para consultar a programação.",
          emptyCtaHref: "/contato.html",
        },
      },
    },
    ads,
    events: [],
  };

  return PublicBootstrapSchema.parse(candidate);
}

export function buildSeedContentBlocks(
  mediaBaseUrl: string = DEFAULT_MEDIA_BASE_URL,
): SeedContentBlockRecord[] {
  const bootstrap = buildSeedBootstrap(mediaBaseUrl);
  const records: SeedContentBlockRecord[] = [];

  for (const [pageKey, pageBlocks] of Object.entries(bootstrap.blocks)) {
    for (const [blockKey, data] of Object.entries(pageBlocks)) {
      records.push({
        pageKey: pageKey as PageKey,
        blockKey,
        schemaVersion: bootstrap.schemaVersion,
        data: data as Record<string, unknown>,
      });
    }
  }

  return records;
}
