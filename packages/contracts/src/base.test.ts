import { describe, expect, it } from "vitest";
import {
  AdSlotSchema,
  CreateEventInputSchema,
  EventSchema,
  MEDIA_MAX_IMAGE_BYTES,
  MEDIA_MAX_VIDEO_BYTES,
  MediaAssetSchema,
  MediaPresignInputSchema,
  ObjectPositionSchema,
  PublicAdSlotSchema,
  SafeAnchorHrefSchema,
  SafeHrefSchema,
  SafeHttpsUrlSchema,
  SafeMailtoHrefSchema,
  SafeYouTubeEmbedUrlSchema,
  SocioFormularioBlockSchema,
  UpdateAdSlotInputSchema,
  UpdateEventInputSchema,
} from "./index";

const UUID_1 = "b62b0b6e-2f40-4a8e-9b5f-710c21a9e1a0";
const UUID_2 = "0c4a35d8-9412-432b-b3d8-3a1bb6d2c112";

describe("common URL & focal point schemas", () => {
  it.each([
    "https://servosdoespiritosanto.com",
    "https://servosdoespiritosanto.com/eventos.html?a=1#topo",
    "/cessao.html",
    "/eventos.html#top",
    "/",
  ])("accepts valid SafeHref: %s", (href) => {
    expect(SafeHrefSchema.safeParse(href).success).toBe(true);
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "//evil.com",
    "/\\evil.com",
    "http://inseguro.com",
    " https://ok.com",
    "https://user:pass@servosdoespiritosanto.com",
    "https://servosdoespiritosanto.com/\nfoo",
    "mailto:contato@servosdoespiritosanto.com",
  ])("rejects unsafe SafeHref: %s", (href) => {
    expect(SafeHrefSchema.safeParse(href).success).toBe(false);
  });

  it("validates SafeHttpsUrlSchema, SafeMailtoHrefSchema, SafeAnchorHrefSchema, SafeYouTubeEmbedUrlSchema", () => {
    expect(
      SafeHttpsUrlSchema.safeParse("https://servosdoespiritosanto.com").success,
    ).toBe(true);
    expect(SafeHttpsUrlSchema.safeParse("/relativo.html").success).toBe(false);

    expect(
      SafeMailtoHrefSchema.safeParse("mailto:contato@servos.org").success,
    ).toBe(true);
    expect(
      SafeMailtoHrefSchema.safeParse(
        "mailto:contato@servos.org?subject=injection",
      ).success,
    ).toBe(false);
    expect(
      SafeMailtoHrefSchema.safeParse("mailto:javascript:alert(1)").success,
    ).toBe(false);

    expect(SafeAnchorHrefSchema.safeParse("#galeria").success).toBe(true);
    expect(SafeAnchorHrefSchema.safeParse("/cessao.html").success).toBe(true);
    expect(SafeAnchorHrefSchema.safeParse("#<script>").success).toBe(false);

    expect(
      SafeYouTubeEmbedUrlSchema.safeParse(
        "https://www.youtube-nocookie.com/embed/bIb8OMp-otQ?rel=0&modestbranding=1",
      ).success,
    ).toBe(true);
    expect(
      SafeYouTubeEmbedUrlSchema.safeParse(
        "https://www.youtube.com/watch?v=bIb8OMp-otQ",
      ).success,
    ).toBe(false);
    expect(
      SafeYouTubeEmbedUrlSchema.safeParse(
        "https://evil.com/embed/bIb8OMp-otQ",
      ).success,
    ).toBe(false);
  });

  it.each([
    "center",
    "center center",
    "center 24%",
    "50% 50%",
    "50% 24%",
    "50.5% 12.25%",
    "left top",
    "right bottom",
    "0% 100%",
  ])("accepts valid ObjectPosition: %s", (pos) => {
    expect(ObjectPositionSchema.safeParse(pos).success).toBe(true);
  });

  it.each([
    "150% 50%",
    "100.01% 50%",
    "-5% 50%",
    "50% 50%; background:red",
    "url(x)",
    "calc(50% + 1px) 50%",
    "top left",
    "50%",
  ])("rejects invalid ObjectPosition: %s", (pos) => {
    expect(ObjectPositionSchema.safeParse(pos).success).toBe(false);
  });
});

describe("media schemas", () => {
  const validImage = {
    id: UUID_1,
    storageKey: "home/3f9a1c.webp",
    publicUrl: "https://media.servosdoespiritosanto.com/home/3f9a1c.webp",
    folder: "home",
    kind: "image",
    mimeType: "image/webp",
    sizeBytes: MEDIA_MAX_IMAGE_BYTES,
    width: 1600,
    height: 900,
    durationMs: null,
    altDefault: "Foto da missão",
    status: "ready",
    uploadedBy: UUID_2,
    createdAt: "2026-12-21T16:45:10.000Z",
  };

  const validVideo = {
    ...validImage,
    storageKey: "hallel/video-01.mp4",
    publicUrl: "https://media.servosdoespiritosanto.com/hallel/video-01.mp4",
    folder: "hallel",
    kind: "video",
    mimeType: "video/mp4",
    sizeBytes: MEDIA_MAX_VIDEO_BYTES,
    durationMs: 15000,
  };

  it("accepts valid image and video within size and mime limits", () => {
    expect(MediaAssetSchema.safeParse(validImage).success).toBe(true);
    expect(MediaAssetSchema.safeParse(validVideo).success).toBe(true);
    expect(
      MediaPresignInputSchema.safeParse({
        folder: "eventos",
        kind: "image",
        mimeType: "image/webp",
        sizeBytes: 248310,
        altDefault: "Cartaz",
      }).success,
    ).toBe(true);
  });

  it("rejects SVG, oversized files, kind/mime mismatch, traversal key, and extra fields", () => {
    expect(
      MediaAssetSchema.safeParse({ ...validImage, mimeType: "image/svg+xml" })
        .success,
    ).toBe(false);
    expect(
      MediaAssetSchema.safeParse({
        ...validImage,
        sizeBytes: MEDIA_MAX_IMAGE_BYTES + 1,
      }).success,
    ).toBe(false);
    expect(
      MediaAssetSchema.safeParse({
        ...validVideo,
        sizeBytes: MEDIA_MAX_VIDEO_BYTES + 1,
      }).success,
    ).toBe(false);
    expect(
      MediaAssetSchema.safeParse({ ...validImage, mimeType: "video/mp4" })
        .success,
    ).toBe(false);
    expect(
      MediaAssetSchema.safeParse({ ...validVideo, mimeType: "image/webp" })
        .success,
    ).toBe(false);
    expect(
      MediaAssetSchema.safeParse({
        ...validImage,
        storageKey: "home/../secret.webp",
      }).success,
    ).toBe(false);
    expect(
      MediaAssetSchema.safeParse({ ...validImage, extra: "nope" }).success,
    ).toBe(false);
  });
});

describe("ads schemas", () => {
  const validAd = {
    id: "ad-leaderboard-retiros",
    pageKey: "home",
    label: "Leaderboard Retiros",
    format: "leaderboard",
    isVisible: false,
    mediaId: UUID_1,
    alt: "Chácara São José",
    ariaLabel: "Conhecer a Chácara São José",
    href: "/cessao.html",
    external: false,
    objectPosition: "50% 50%",
    startsAt: "2026-12-20T00:00:00-04:00",
    endsAt: "2026-12-31T23:59:59-04:00",
  };

  it("accepts valid ad payloads and rejects invalid dates, href, or extra fields", () => {
    expect(AdSlotSchema.safeParse(validAd).success).toBe(true);
    expect(
      UpdateAdSlotInputSchema.safeParse({
        isVisible: false,
        mediaId: UUID_1,
        alt: "Chácara São José",
        ariaLabel: "Conhecer a Chácara",
        href: "/cessao.html",
        external: false,
        objectPosition: "50% 50%",
        startsAt: null,
        endsAt: null,
      }).success,
    ).toBe(true);
    expect(
      PublicAdSlotSchema.safeParse({
        id: "ad-leaderboard-retiros",
        format: "leaderboard",
        visible: false,
        media: {
          src: "https://media.servosdoespiritosanto.com/ads/retiro.webp",
          width: 1200,
          height: 400,
        },
        alt: "Chácara São José",
        ariaLabel: "Conhecer a Chácara",
        href: "/cessao.html",
        external: false,
        objectPosition: "50% 50%",
      }).success,
    ).toBe(true);

    expect(
      AdSlotSchema.safeParse({
        ...validAd,
        startsAt: "2026-12-31T00:00:00Z",
        endsAt: "2026-12-20T00:00:00Z",
      }).success,
    ).toBe(false);
    expect(
      AdSlotSchema.safeParse({ ...validAd, href: "javascript:void(0)" })
        .success,
    ).toBe(false);
    expect(AdSlotSchema.safeParse({ ...validAd, extra: true }).success).toBe(
      false,
    );
  });
});

describe("events schemas", () => {
  const validEvent = {
    id: "evt-1",
    slug: "retiro-de-carnaval-2027",
    title: "Retiro de Carnaval 2027",
    summary: "Quatro dias de oração.",
    cover: "https://media.servosdoespiritosanto.com/eventos/carnaval.webp",
    description: "Descrição completa",
    schedule: "Sábado 08:00",
    importantInfo: "Trazer Bíblia.",
    location: {
      name: "Chácara São José",
      address: "Estrada X",
      city: "Cuiabá",
      state: "MT",
      maps: "https://maps.google.com/?q=-15.6,-56.1",
    },
    startDate: "2027-02-06",
    endDate: "2027-02-09",
    startsAt: "2027-02-06T08:00:00-04:00",
    endsAt: "2027-02-09T18:00:00-04:00",
    displayStartsAt: "2026-12-20",
    displayEndsAt: "2027-02-10",
    registrationUrl: "https://servosdoespiritosanto.com/inscricao",
    registrationStarts: "2026-12-21",
    registrationEnds: "2027-02-05",
    registrationStartsAt: "2026-12-21T00:00:00-04:00",
    registrationEndsAt: "2027-02-05T23:59:59-04:00",
    status: "published",
    featured: true,
    fixed: false,
    label: "Retiro",
  };

  it("accepts valid event, create input, and partial update without injecting defaults", () => {
    expect(EventSchema.safeParse(validEvent).success).toBe(true);
    expect(
      CreateEventInputSchema.safeParse({
        slug: "retiro-de-carnaval-2027",
        title: "Retiro de Carnaval 2027",
      }).success,
    ).toBe(true);
    expect(UpdateEventInputSchema.parse({ title: "Novo título" })).toEqual({
      title: "Novo título",
    });
  });

  it("rejects inverted ranges, unsafe URLs, oversized title, and extra fields", () => {
    expect(
      EventSchema.safeParse({
        ...validEvent,
        startsAt: "2027-02-10T08:00:00-04:00",
        endsAt: "2027-02-09T18:00:00-04:00",
      }).success,
    ).toBe(false);
    expect(
      EventSchema.safeParse({
        ...validEvent,
        displayStartsAt: "2027-02-11",
        displayEndsAt: "2027-02-10",
      }).success,
    ).toBe(false);
    expect(
      EventSchema.safeParse({
        ...validEvent,
        registrationStartsAt: "2027-02-06T00:00:00-04:00",
        registrationEndsAt: "2027-02-05T23:59:59-04:00",
      }).success,
    ).toBe(false);
    expect(
      EventSchema.safeParse({
        ...validEvent,
        registrationUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
    expect(
      EventSchema.safeParse({ ...validEvent, title: "a".repeat(161) }).success,
    ).toBe(false);
    expect(EventSchema.safeParse({ ...validEvent, extra: 1 }).success).toBe(
      false,
    );
    expect(
      CreateEventInputSchema.safeParse({
        slug: "retiro-teste",
        title: "Retiro Teste",
        startsAt: "2027-02-10",
        endsAt: "2027-02-09",
      }).success,
    ).toBe(false);
    expect(
      UpdateEventInputSchema.safeParse({
        displayStartsAt: "2027-02-10",
        displayEndsAt: "2027-02-09",
      }).success,
    ).toBe(false);
    expect(
      SafeYouTubeEmbedUrlSchema.safeParse(
        "https://www.youtube-nocookie.com:8443/embed/abcdefghijk",
      ).success,
    ).toBe(false);
    expect(
      EventSchema.safeParse({
        ...validEvent,
        startsAt: "2027-02-10",
        endsAt: "2027-02-10T06:00:00-04:00",
      }).success,
    ).toBe(true);
    const validSocioForm = {
      title: "Seja Benfeitor",
      subtitle: "Preencha seus dados",
      action: "https://formsubmit.co/contato@servosdoespiritosanto.com",
      nextUrl: "https://servosdoespiritosanto.com/socio.html",
      subject: "Novo Benfeitor",
      disclaimer: "Seus dados estão protegidos.",
      submitLabel: "Enviar",
    };
    expect(SocioFormularioBlockSchema.safeParse(validSocioForm).success).toBe(
      true,
    );
    expect(
      SocioFormularioBlockSchema.safeParse({
        ...validSocioForm,
        action: "https://evil.example/steal",
      }).success,
    ).toBe(false);
  });
});
