import { describe, expect, it } from "vitest";
import {
  BOOTSTRAP_SCHEMA_VERSION,
  CONTENT_BLOCK_SCHEMAS,
  CessaoFaqBlockSchema,
  PAGE_KEYS,
  PublicBootstrapSchema,
  getContentBlockSchema,
} from "./index";

const MEDIA = {
  src: "https://media.servosdoespiritosanto.com/home/sample.webp",
  width: 1600,
  height: 900,
};

const BANNER_CTA = {
  id: "cta-exemplo",
  badge: "Vocacional",
  title: "ONDE DEUS",
  highlight: "TE QUER?",
  description: "Venha discernir seu chamado na Missão Servos.",
  image: MEDIA,
  alt: "Chamado vocacional",
  cta: {
    label: "Fale conosco",
    href: "/contato.html",
    variant: "yellow" as const,
  },
};

function makeShowcaseCard(id: string) {
  return {
    id,
    title: "CARD TÍTULO",
    subtitle: "SUBTÍTULO",
    image: MEDIA,
    alt: "Descrição da foto",
    objectPosition: "center 24%",
    href: "/sobre.html",
  };
}

function makeJournalArticle(id: string) {
  return {
    id,
    title: "Evangelização no dia a dia",
    meta: "Frente de missão",
    summary: "Resumo da reportagem editorial.",
    image: MEDIA,
    alt: "Foto da matéria",
    objectPosition: "center 25%",
    href: "/sobre.html",
  };
}

function makeValidBootstrap() {
  return {
    schemaVersion: BOOTSTRAP_SCHEMA_VERSION,
    generatedAt: "2026-12-21T16:45:10.000Z",
    blocks: {
      site: {
        global: {
          name: "Missão Servos do Espírito Santo",
          shortName: "Missão Servos",
          brandMark: "mises.",
          tagline:
            "Anunciar o evangelho com alegria para que Cristo seja tudo em todos.",
          motto: "Deus provê Deus Proverá.",
          defaultDescription: "Conheça a Missão Servos do Espírito Santo.",
          defaultOgImage: "/media/og/og-banner.jpg",
          favicon: "/media/og/favicon.png",
          contact: {
            whatsappNumber: "(65) 99223-7716",
            whatsappUrl: "https://wa.me/5565992237716",
            email: "missaoservosdoespiritosanto@gmail.com",
            addressTitle: "Chácara São José - Santana",
            addressCity: "Nossa Senhora do Livramento - MT",
            addressShortCity: "N. S. do Livramento - MT",
            mapsUrl: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
            mapsShortUrl: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
          },
          socialLinks: [
            {
              href: "https://www.instagram.com/missaoservosdoespiritosanto/",
              icon: "fa-brands fa-instagram",
              label: "Instagram",
              className: "instagram",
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
                  label: "Quem Somos",
                  description: "Nossa essência",
                  href: "/sobre.html",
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
          ],
          headerCta: {
            key: "socio",
            label: "Ajude a Obra",
            href: "/socio.html",
          },
          footerColumns: [
            {
              title: "A Missão",
              links: [{ label: "Quem Somos", href: "/sobre.html" }],
            },
            {
              title: "Frentes",
              links: [{ label: "Hallel", href: "/hallel.html" }],
            },
            {
              title: "Contato",
              links: [
                {
                  label: "E-mail",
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
              image: MEDIA,
              alt: "Banner principal",
              href: "/hallel.html",
            },
          ],
        },
        hero_showcase: {
          mainCard: {
            ...makeShowcaseCard("hero-caminho"),
            slides: [{ image: MEDIA, alt: "Peregrinos" }],
          },
          stackedCards: [
            makeShowcaseCard("hero-vida"),
            makeShowcaseCard("hero-missionarios"),
          ],
        },
        frentes: {
          sectionTitle: "Nossas Frentes",
          leadArticle: makeJournalArticle("lead-frentes"),
          articles: [
            makeJournalArticle("artigo-hallel"),
            makeJournalArticle("artigo-caminho"),
          ],
        },
        boletim: {
          sectionTitle: "Boletim",
          items: [
            {
              id: "boletim-hallel",
              title: "Acampamento Hallel",
              tag: "Juventude",
              href: "/hallel.html",
            },
          ],
        },
        programacao: {
          sectionTitle: "Programação",
          items: [
            {
              id: "sched-bom-dia",
              when: "Seg-Sex 6h",
              title: "Bom dia com São José",
              href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
              external: true,
            },
          ],
        },
        digital: {
          sectionTitle: "Continente Digital",
          leadArticle: makeJournalArticle("lead-digital"),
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
            { value: "5", numericTarget: 5, suffix: "+", label: "Países" },
          ],
          channels: {
            youtubeHref: "https://www.youtube.com/c/missaoservosdoespiritosanto",
            youtubeLabel: "Assistir no YouTube",
            facebookHref:
              "https://www.facebook.com/missaoservosdoespiritosanto/reels/",
            facebookLabel: "Bastidores no Facebook",
          },
        },
        lives: {
          sectionTitle: "Lives",
          cards: [
            {
              id: "live-1",
              title: "Bom dia com São José",
              meta: "Oração matinal",
              image: MEDIA,
              alt: "Live 1",
              href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
              external: true,
            },
            {
              id: "live-2",
              title: "Terço das Famílias",
              meta: "Sábados 6h",
              image: MEDIA,
              alt: "Live 2",
              href: "https://www.youtube.com/c/missaoservosdoespiritosanto",
              external: true,
            },
            {
              id: "live-3",
              title: "XIII Aniversário",
              meta: "Especial",
              image: MEDIA,
              alt: "Live 3",
              href: "https://www.youtube.com/watch?v=bMxbhSoSlBM",
              external: true,
            },
          ],
        },
        carisma: {
          sectionTitle: "Carisma",
          sectionLinkLabel: "Ver tudo",
          sectionLinkHref: "/sobre.html",
          cards: [
            makeShowcaseCard("carisma-1"),
            makeShowcaseCard("carisma-2"),
            makeShowcaseCard("carisma-3"),
          ],
        },
        sustente: {
          title: "Sustente a missão.",
          text: "A missão se faz com a oração e generosidade.",
          note: "Contribuição via PIX.",
          image: MEDIA,
          imageAlt: "Missionárias",
          cta: { label: "Quero ser Benfeitor", href: "/socio.html" },
        },
        citacao: {
          opening: "É a salvação dos homens...",
          middle: "Ela é capaz de suscitar a fé.",
          highlight: "Enfim, ela é a Verdade.",
          closing: "Bem merece que o apóstolo lhe consagre a vida.",
          cite: "— Evangelii Nuntiandi, 5",
        },
      },
      sobre: {
        hero: {
          kicker: "Nossa Essência",
          title: "Anunciar a Palavra de Deus.",
          descriptionLines: ["Sede em Nossa Senhora do Livramento - MT."],
          image: MEDIA,
          imageAlt: "Missionários",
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
          profecia: "Preparai vossas mochilas...",
        },
        video: {
          embedUrl:
            "https://www.youtube-nocookie.com/embed/bIb8OMp-otQ?rel=0&modestbranding=1",
          title: "Vídeo Institucional Missão Servos",
        },
        vocacional: {
          title: "Caminho Vocacional",
          subtitle: "Como fazer parte?",
          steps: [
            { number: "01", title: "O Chamado", description: "Primeiro passo." },
            { number: "02", title: "Vocacional", description: "Discernimento." },
            { number: "03", title: "Discipulado", description: "Formação." },
          ],
        },
        pertencas: {
          kicker: "Formas de Vida",
          title: "Pertenças",
          cards: [
            {
              id: "comunidade-vida",
              badge: "",
              title: "Comunidade de Vida",
              subtitle: "Deixam tudo.",
              paragraphs: ["Consagrados em tempo integral."],
              theme: "dark",
              image: MEDIA,
              alt: "Comunidade de Vida",
            },
            {
              id: "terceiro-elo",
              badge: "",
              title: "3º Elo",
              subtitle: "No mundo.",
              paragraphs: ["Famílias e jovens."],
              theme: "light",
              image: MEDIA,
              alt: "Terceiro Elo",
            },
            {
              id: "amigos-comunidade",
              badge: "",
              title: "Amigos",
              subtitle: "Braços que sustentam.",
              paragraphs: ["Caminham junto."],
              theme: "dark",
              image: MEDIA,
              alt: "Amigos",
            },
          ],
        },
        cta: BANNER_CTA,
      },
      fundacao: {
        abertura: {
          title: "A Fundação",
          subtitle: "A história e a origem.",
          leadPrefix: "A Missão",
          leadRest: "nasceu de um sim improvável.",
          secondParagraph: "Tudo começou com reuniões simples.",
          statement: "Não é obra humana.",
          statementCite: "Missão Servos",
        },
        fundadores: {
          title: "Fundadores",
          subtitle: "Vidas ofertadas.",
          items: [
            {
              id: "robson-mialho",
              role: "Fundador",
              name: "Robson Mialho",
              quote: "Um pequeno vaso.",
              theme: "yellow",
              image: MEDIA,
              alt: "Robson",
            },
            {
              id: "irany-cruz",
              role: "Cofundadora",
              name: "Irany Cruz",
              quote: "O sim materno.",
              theme: "white",
              image: MEDIA,
              alt: "Irany",
            },
            {
              id: "dona-cila",
              role: "Cofundadora",
              name: "Dona Cila",
              quote: "O silêncio da intercessão.",
              theme: "black",
              image: MEDIA,
              alt: "Dona Cila",
            },
          ],
        },
        cta: BANNER_CTA,
      },
      caminho: {
        hero: {
          label: "Retiro Itinerante",
          titleLine1: "Caminho de",
          titleStroke: "São José",
          image: MEDIA,
          imageAlt: "Estrada",
          imageObjectPosition: "center 86%",
        },
        stats: {
          items: [
            {
              value: "56",
              numericTarget: 56,
              label: "Quilômetros",
              description: "Silêncio e superação.",
            },
            {
              value: "3",
              numericTarget: 3,
              label: "Dias",
              description: "Encontro com Deus.",
            },
          ],
        },
        capitulos: {
          items: [
            {
              id: "partida",
              title: "A Partida",
              text: "Começa na Chácara.",
              align: "left",
              image: MEDIA,
              alt: "Partida",
            },
            {
              id: "trajeto",
              title: "O Trajeto",
              text: "Rezar com os pés.",
              align: "right",
              image: MEDIA,
              alt: "Trajeto",
            },
            {
              id: "graca",
              title: "A Graça",
              text: "A chegada no Vale.",
              align: "left",
              image: MEDIA,
              alt: "Graça",
            },
          ],
        },
        citacao: {
          text: "Vi claramente que este pai me tirou com maior bem.",
          author: "— Santa Teresa D'Ávila",
        },
        album: {
          items: [
            {
              id: "album-1",
              image: MEDIA,
              alt: "Foto do álbum",
              row: "top",
              orientation: "landscape",
            },
          ],
        },
        cta: {
          title: "Quer viver o Caminho?",
          description: "Fale com nossa equipe.",
          buttonLabel: "Saiba mais",
          href: "https://wa.me/5565992237716",
          external: true,
        },
      },
      hallel: {
        hero: {
          metaTitle: "Hallel 2026 | Missão Servos",
          metaDescription: "Três dias de acampamento, música e adoração.",
          srTitle: "Hallel — Missão Servos",
          bannerImage: MEDIA,
          bannerAlt: "Jovens no Hallel",
        },
        frases: {
          opening: {
            quote: "Não tenhais medo de ser santos!",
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
              ariaLabel: "Abrir foto: Louvor",
              image: MEDIA,
              alt: "Louvor",
            },
            {
              type: "video",
              id: "lual",
              row: "top",
              ariaLabel: "Abrir vídeo: Lual",
              src: "/media/videos/hallel-lual.mp4",
              poster: MEDIA,
              alt: "Vídeo do lual",
            },
          ],
        },
        cta: {
          title: "Faça parte da próxima edição.",
          description: "Datas e inscrições pelo WhatsApp.",
          buttonLabel: "CONSULTAR INSCRIÇÕES",
          href: "https://wa.me/5565992237716",
          external: true,
        },
      },
      cessao: {
        hero: {
          title: "Faça o seu retiro na Missão.",
          description: "A Chácara São José acolhe retiros espirituais.",
          quote: "O fruto do amor é o serviço.",
          cite: "Santa Teresa de Calcutá",
          image: MEDIA,
          imageAlt: "São José",
          ctaLabel: "Consultar Valores",
          ctaHref: "https://wa.me/5565992237716",
          secondaryCtaLabel: "Ver Fotos",
          secondaryCtaHref: "#galeria",
        },
        estrutura: {
          title: "Estrutura Completa",
          subtitle: "Tudo em um só lugar.",
          description: "Dispomos de refeitório, capela e auditório.",
          specs: [
            { title: "Capela", detail: "Missas e adoração." },
            { title: "Alojamentos", detail: "Até 80 pessoas." },
            { title: "Cozinha", detail: "Fogões industriais." },
            { title: "Auditório", detail: "Área coberta." },
          ],
          image: MEDIA,
          imageAlt: "Capela",
        },
        galeria: {
          title: "Conheça Cada Detalhe",
          subtitle: "Explore os espaços.",
          items: [
            {
              type: "image",
              id: "capela-lado",
              category: "capela",
              image: MEDIA,
              alt: "Capela",
              label: "Nossa Capela",
            },
            {
              type: "video",
              id: "video-igreja",
              category: "capela",
              src: "/media/videos/chacara-igreja.mp4",
              label: "A Igreja",
            },
          ],
        },
        faq: {
          title: "Dúvidas Frequentes",
          subtitle: "Informações práticas.",
          items: [
            {
              id: "capacidade",
              question: "Qual a capacidade máxima de hospedagem?",
              paragraphs: [
                {
                  segments: [
                    { text: "A chácara comporta até " },
                    { text: "80", bold: true },
                    { text: " pessoas confortavelmente instaladas." },
                  ],
                },
                {
                  segments: [
                    { text: "Saiba mais em " },
                    { text: "Contato", href: "/contato.html" },
                    { text: "." },
                  ],
                },
              ],
            },
          ],
        },
        cta: BANNER_CTA,
      },
      socio: {
        hero: {
          title: "Seu sim sustenta nossa missão.",
          subtitle: "Torne-se um benfeitor.",
          lead: "A missão se faz com oração e generosidade.",
        },
        frutos: {
          slides: [
            { id: "socio-1", image: MEDIA, alt: "Frutos da Missão Servos" },
          ],
        },
        pix: {
          title: "Doação Rápida via PIX",
          description: "Use o QR Code ou copie a chave.",
          keyLabel: "Chave CNPJ",
          keyValue: "20.763.459/0001-54",
          beneficiary: "Favorecido: Missão Servos do Espírito Santo",
          qrImage: MEDIA,
          qrAlt: "QR Code Pix",
        },
        pilares: {
          title: "O que o seu sim sustenta",
          subtitle: "Cada gesto alcança vidas.",
          items: [
            { title: "Evangelização", description: "Encontros e retiros." },
            { title: "Casa de Missão", description: "Manutenção da chácara." },
            { title: "Vida Missionária", description: "Sustento diário." },
          ],
        },
        formulario: {
          title: "Cadastro de Benfeitor",
          subtitle: "Preencha seus dados.",
          action: "https://formsubmit.co/ins.servos@gmail.com",
          nextUrl: "https://servosdoespiritosanto.com",
          subject: "Novo Benfeitor Cadastrado!",
          disclaimer: "Os dados são enviados via FormSubmit.",
          submitLabel: "Enviar cadastro",
        },
      },
      contato: {
        hero: {
          title: "Fale Conosco",
          subtitle: "Dúvidas e pedidos de oração.",
        },
        canais: {
          items: [
            {
              id: "whatsapp",
              label: "Atendimento",
              title: "WhatsApp",
              lines: ["(65) 99223-7716"],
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
              lines: ["Chácara São José"],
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
          subtitle: "Atendimento fraterno.",
          description: "Entre em contato pelo canal mais prático.",
          image: MEDIA,
          imageAlt: "São José",
        },
        cta: BANNER_CTA,
      },
      eventos: {
        header: {
          metaTitle: "Agenda e Eventos | Missão Servos",
          title: "Eventos e experiências",
          subtitle: "Escolha um evento para conhecer melhor.",
          emptyMessage: "Nenhum evento publicado no momento.",
          emptyCtaLabel: "Fale com a missão para consultar a programação.",
          emptyCtaHref: "/contato.html",
        },
      },
    },
    ads: [
      {
        id: "ad-leaderboard-retiros",
        format: "leaderboard",
        visible: false,
        media: MEDIA,
        alt: "Chácara São José",
        ariaLabel: "Conhecer a Chácara",
        href: "/cessao.html",
        external: false,
        objectPosition: "50% 50%",
      },
    ],
    events: [
      {
        id: "evt-1",
        slug: "retiro-de-carnaval-2027",
        title: "Retiro de Carnaval 2027",
        summary: "Quatro dias de oração.",
        cover: "https://media.servosdoespiritosanto.com/eventos/carnaval.webp",
        description: "Descrição completa.",
        schedule: "Sábado 08:00",
        importantInfo: "Trazer Bíblia.",
        location: {
          name: "Chácara São José",
          address: "",
          city: "Nossa Senhora do Livramento",
          state: "MT",
          maps: "https://maps.app.goo.gl/YXsdRa7MU31FSX6W7",
        },
        startDate: "2027-02-06",
        endDate: "2027-02-09",
        startsAt: "2027-02-06T08:00:00-04:00",
        endsAt: "2027-02-09T18:00:00-04:00",
        displayStartsAt: "",
        displayEndsAt: "",
        registrationUrl: "",
        registrationStarts: "",
        registrationEnds: "",
        registrationStartsAt: "",
        registrationEndsAt: "",
        status: "published",
        featured: true,
        fixed: false,
      },
    ],
  };
}

describe("PublicBootstrapSchema & CONTENT_BLOCK_SCHEMAS", () => {
  it("accepts a complete valid bootstrap covering all 9 pages + site", () => {
    const parsed = PublicBootstrapSchema.parse(makeValidBootstrap());
    expect(parsed.schemaVersion).toBe(1);
    expect(Object.keys(parsed.blocks).sort()).toEqual([...PAGE_KEYS].sort());
  });

  it("looks up every registered block schema safely and blocks prototype keys", () => {
    for (const pageKey of PAGE_KEYS) {
      for (const blockKey of Object.keys(CONTENT_BLOCK_SCHEMAS[pageKey])) {
        expect(getContentBlockSchema(pageKey, blockKey)).toBeDefined();
      }
    }
    expect(getContentBlockSchema("home", "nao_existe")).toBeUndefined();
    expect(getContentBlockSchema("home", "__proto__")).toBeUndefined();
    expect(getContentBlockSchema("home", "constructor")).toBeUndefined();
    expect(getContentBlockSchema("site", "toString")).toBeUndefined();
  });

  it("rejects extra fields on root, page, block, and nested items (.strict())", () => {
    const rootExtra: Record<string, unknown> = {
      ...makeValidBootstrap(),
      extraRoot: true,
    };
    expect(PublicBootstrapSchema.safeParse(rootExtra).success).toBe(false);

    const blocksExtra = makeValidBootstrap();
    const withPageExtra = {
      ...blocksExtra,
      blocks: {
        ...blocksExtra.blocks,
        eventos: { ...blocksExtra.blocks.eventos, extraBlock: {} },
      },
    };
    expect(PublicBootstrapSchema.safeParse(withPageExtra).success).toBe(false);

    const withNestedExtra = makeValidBootstrap();
    const nested = {
      ...withNestedExtra,
      blocks: {
        ...withNestedExtra.blocks,
        home: {
          ...withNestedExtra.blocks.home,
          boletim: {
            ...withNestedExtra.blocks.home.boletim,
            items: [
              {
                ...withNestedExtra.blocks.home.boletim.items[0],
                extraField: "nope",
              },
            ],
          },
        },
      },
    };
    expect(PublicBootstrapSchema.safeParse(nested).success).toBe(false);
  });

  it("rejects oversized strings exceeding schema limits", () => {
    const bigBoletim = makeValidBootstrap();
    const firstBoletim = bigBoletim.blocks.home.boletim.items[0];
    if (!firstBoletim) throw new Error("Missing boletim fixture");
    firstBoletim.title = "x".repeat(43);
    expect(PublicBootstrapSchema.safeParse(bigBoletim).success).toBe(false);

    const bigTagline = makeValidBootstrap();
    bigTagline.blocks.site.global.tagline = "x".repeat(221);
    expect(PublicBootstrapSchema.safeParse(bigTagline).success).toBe(false);

    const bigQuestion = makeValidBootstrap();
    const firstFaq = bigQuestion.blocks.cessao.faq.items[0];
    if (!firstFaq) throw new Error("Missing faq fixture");
    firstFaq.question = "x".repeat(201);
    expect(PublicBootstrapSchema.safeParse(bigQuestion).success).toBe(false);
  });

  it("rejects malicious URLs in nested blocks", () => {
    const badHref = makeValidBootstrap();
    const firstBoletim = badHref.blocks.home.boletim.items[0];
    if (!firstBoletim) throw new Error("Missing boletim fixture");
    firstBoletim.href = "javascript:alert(1)";
    expect(PublicBootstrapSchema.safeParse(badHref).success).toBe(false);

    const badDataUrl = makeValidBootstrap();
    badDataUrl.blocks.site.global.defaultOgImage =
      "data:image/svg+xml,<svg></svg>";
    expect(PublicBootstrapSchema.safeParse(badDataUrl).success).toBe(false);

    const badProtoRel = makeValidBootstrap();
    badProtoRel.blocks.eventos.header.emptyCtaHref = "//evil.com/phish";
    expect(PublicBootstrapSchema.safeParse(badProtoRel).success).toBe(false);

    const badEmbed = makeValidBootstrap();
    badEmbed.blocks.sobre.video.embedUrl =
      "https://www.youtube.com/embed/bIb8OMp-otQ";
    expect(PublicBootstrapSchema.safeParse(badEmbed).success).toBe(false);

    const badMailto = makeValidBootstrap();
    const firstFooterLink =
      badMailto.blocks.site.navigation.footerColumns[2]?.links[0];
    if (!firstFooterLink) throw new Error("Missing footer link fixture");
    firstFooterLink.href = "mailto:teste@servos.org?subject=spam";
    expect(PublicBootstrapSchema.safeParse(badMailto).success).toBe(false);
  });

  it("rejects raw HTML tags and legacy answerHtml in cessao FAQ", () => {
    const baseFaq = {
      title: "Dúvidas Frequentes",
      subtitle: "Informações práticas.",
      items: [
        {
          id: "capacidade",
          question: "Qual a capacidade máxima?",
          paragraphs: [{ segments: [{ text: "Até 80 pessoas." }] }],
        },
      ],
    };
    expect(CessaoFaqBlockSchema.safeParse(baseFaq).success).toBe(true);

    expect(
      CessaoFaqBlockSchema.safeParse({
        ...baseFaq,
        items: [
          {
            id: "capacidade",
            question: "Qual a capacidade?",
            answerHtml: "Até <strong>80</strong> pessoas.",
          },
        ],
      }).success,
    ).toBe(false);

    for (const raw of [
      "Até <strong>80</strong> pessoas.",
      "<script>alert(1)</script>",
      "Primeira linha <br /> segunda linha",
    ]) {
      expect(
        CessaoFaqBlockSchema.safeParse({
          ...baseFaq,
          items: [
            {
              id: "capacidade",
              question: "Qual a capacidade?",
              paragraphs: [{ segments: [{ text: raw }] }],
            },
          ],
        }).success,
      ).toBe(false);
    }
  });

  it("rejects invalid fixed tuple counts", () => {
    const badLives = makeValidBootstrap();
    const livesData = {
      ...badLives,
      blocks: {
        ...badLives.blocks,
        home: {
          ...badLives.blocks.home,
          lives: {
            ...badLives.blocks.home.lives,
            cards: badLives.blocks.home.lives.cards.slice(0, 2),
          },
        },
      },
    };
    expect(PublicBootstrapSchema.safeParse(livesData).success).toBe(false);

    const badSpecs = makeValidBootstrap();
    const specsData = {
      ...badSpecs,
      blocks: {
        ...badSpecs.blocks,
        cessao: {
          ...badSpecs.blocks.cessao,
          estrutura: {
            ...badSpecs.blocks.cessao.estrutura,
            specs: badSpecs.blocks.cessao.estrutura.specs.slice(0, 3),
          },
        },
      },
    };
    expect(PublicBootstrapSchema.safeParse(specsData).success).toBe(false);
  });
});
