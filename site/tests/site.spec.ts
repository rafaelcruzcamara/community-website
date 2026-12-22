import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).hostname === "127.0.0.1")
      return route.continue();
    return route.abort(); // Do not contact third parties or submit real registrations.
  });
});

test("all published pages have working local resources, links and one main landmark", async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  const pages = [
    "/",
    "/fundacao.html",
    "/sobre.html",
    "/caminho.html",
    "/hallel.html",
    "/cessao.html",
    "/contato.html",
    "/socio.html",
    "/eventos.html",
    "/inscricao.html",
    "/eventos/evento-de-teste.html",
  ];
  const checked = new Set<string>();
  for (const path of pages) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /\S/,
    );
    const urls = await page
      .locator("a[href], img[src], video[src], script[src], link[href]")
      .evaluateAll((elements) =>
        elements.map(
          (element) =>
            element.getAttribute("href") || element.getAttribute("src") || "",
        ),
      );
    for (const raw of urls) {
      const url = new URL(raw, page.url());
      if (url.origin !== new URL(page.url()).origin) continue;
      if (!checked.has(url.pathname)) {
        checked.add(url.pathname);
        const response = await request.head(url.href);
        expect(response.status(), `${path}: ${raw}`).toBe(200);
      }
      if (url.hash && url.pathname === new URL(page.url()).pathname) {
        await expect(
          page.locator(`[id="${decodeURIComponent(url.hash.slice(1))}"]`),
        ).toHaveCount(1);
      }
    }
  }
  expect((await request.get("/eventos/rascunho.html")).status()).toBe(404);
  expect((await request.get("/teste.html")).status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/eventos/evento-de-teste.html");
  expect(sitemap).not.toContain("rascunho");
  expect(sitemap).not.toContain("inscricao.html");
});

test("registration fallback has no personal data form and Hallel offers contact", async ({
  page,
}) => {
  await page.goto("/inscricao.html?id=hallel");
  await expect(page.locator("form")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Consultar inscrições pelo WhatsApp" }),
  ).toHaveAttribute("href", "https://wa.me/5565992237716");
  await page.goto("/hallel.html");
  await expect(
    page.getByRole("link", { name: "CONSULTAR INSCRIÇÕES" }),
  ).toHaveAttribute("href", /^https:\/\/wa.me\//);
});

test("gallery opens matching media by keyboard, traps focus and restores it", async ({
  page,
}) => {
  await page.goto("/cessao.html");
  const opener = page.getByRole("button", {
    name: "Abrir: Auditório para Formações",
    exact: true,
  });
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute(
    "src",
    /auditorio.*\.(jpg|webp)$/,
  );
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  await page
    .getByText("Qual a capacidade máxima de hospedagem?", { exact: true })
    .click();
  await expect(page.locator("details[open]")).toHaveCount(1);
  await expect(page.locator("details[open] .faq-answer p strong")).toHaveText(
    "80",
  );
  await page
    .getByText("É possível alugar apenas para passar o dia?", { exact: true })
    .click();
  const dayPassAnswer = page.locator("details", {
    hasText: "É possível alugar apenas para passar o dia?",
  });
  await expect(dayPassAnswer.locator(".faq-answer p")).toHaveCount(2);
  await expect(dayPassAnswer.locator(".faq-answer br")).toHaveCount(0);
});

test("content, banners, FAQ and final counters work without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const origin = baseURL ?? "http://127.0.0.1:4321";
  const context = await browser.newContext({ javaScriptEnabled: false });
  await context.route("**/*", (route) => {
    if (new URL(route.request().url()).hostname === "127.0.0.1")
      return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto(`${origin}/`, {
    waitUntil: "domcontentloaded",
  });
  const hallelSlide = page.locator(
    '[data-home-carousel] a[href="/hallel.html"]',
  );
  await expect(hallelSlide).toBeVisible();
  expect(await hallelSlide.evaluate((el) => el.hasAttribute("inert"))).toBe(
    false,
  );
  await page.goto(`${origin}/caminho.html`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator("h1")).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-target="56"]')).toHaveText("56");
  await expect(page.locator("nav")).toHaveCount(1);
  await expect(page.locator(".story-block .chapter-num")).toHaveCount(0);
  await expect(page.locator(".story-block h2")).toHaveText([
    "A Partida",
    "O Trajeto",
    "A Graça",
  ]);
  await page.goto(`${origin}/cessao.html`, {
    waitUntil: "domcontentloaded",
  });
  await page.locator(".faq-item summary").first().click();
  await expect(page.locator("details[open] .faq-answer")).toBeVisible();
  await context.close();
});

test("mobile menu and carousel work with keyboard and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator('[data-slide-index="0"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Ir para banner 3" }).click();
  await expect(page.locator('[data-slide-index="2"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(
    page
      .locator("[data-mises-nav]")
      .getByRole("link", { name: "Eventos", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeFocused();
  await page.goto("/contato.html");
  await expect(page.locator("[data-mises-nav]")).toHaveCSS("display", "flex");
});

test("header dropdown menus open, close siblings and close on Escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const nav = page.locator("[data-mises-nav]");
  const missaoSummary = nav.locator("summary", { hasText: "A Missão" });
  const frentesSummary = nav.locator("summary", {
    hasText: "Frentes e Espaços",
  });

  await missaoSummary.click();
  await expect(
    nav.getByRole("link", { name: /Quem Somos e Carisma/ }),
  ).toBeVisible();
  await expect(
    nav.getByRole("link", { name: /Fundação e Fundadores/ }),
  ).toBeVisible();

  await frentesSummary.click();
  await expect(
    nav.getByRole("link", { name: /Chácara e Retiros/ }),
  ).toBeVisible();
  await expect(
    nav.getByRole("link", { name: /Quem Somos e Carisma/ }),
  ).not.toBeVisible();

  await page.keyboard.press("Escape");
  await expect(
    nav.getByRole("link", { name: /Chácara e Retiros/ }),
  ).not.toBeVisible();
  await expect(frentesSummary).toBeFocused();
});

test("donation page offers PIX and event dates are stable", async ({
  page,
}) => {
  await page.goto("/socio.html");
  await expect(
    page.locator("[data-donation-carousel] .carousel-dot"),
  ).toHaveCount(0);
  const donationSlides = await page
    .locator("[data-donation-carousel] .impact-img")
    .count();
  expect(donationSlides).toBeGreaterThan(0);
  await expect(page.locator("#pixKey")).toHaveText(/\S/);
  await expect(page.locator("[data-copy-pix]")).toHaveAttribute(
    "type",
    "button",
  );
  await expect(page.getByRole("button", { name: "Copiar Chave" })).toBeVisible();
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await page.goto("/cessao.html");
  const unsafeBlankLinks = await page
    .locator('a[target="_blank"]:not([rel*="noopener"])')
    .count();
  expect(unsafeBlankLinks).toBe(0);
  await page.goto("/eventos.html");
  const testEventCard = page.locator(
    '.event-card[href="/eventos/evento-de-teste.html"]',
  );
  await expect(testEventCard.locator(".event-card__meta")).toContainText(
    "12/05/2030",
  );
  await testEventCard.click();
  await expect(page).toHaveURL(/evento-de-teste.html$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://servosdoespiritosanto.com/eventos/evento-de-teste.html",
  );
});

test("carousel stays stopped while either pointer or keyboard focus is inside", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/");
  const carousel = page.locator("[data-home-carousel]");
  const firstDot = carousel.locator('[data-slide-index="0"]');
  const activeIndex = () =>
    carousel
      .locator('[aria-pressed="true"][data-slide-index]')
      .getAttribute("data-slide-index");

  await carousel.hover();
  await firstDot.focus();
  const initial = await activeIndex();
  await page.locator("[data-mises-nav] a").first().focus();
  await page.clock.fastForward(6000);
  expect(await activeIndex()).toBe(initial);

  await page.mouse.move(0, 0);
  await page.clock.fastForward(6000);
  expect(await activeIndex()).not.toBe(initial);

  await firstDot.focus();
  await carousel.hover();
  await page.mouse.move(0, 0);
  const focused = await activeIndex();
  await page.clock.fastForward(6000);
  expect(await activeIndex()).toBe(focused);
});

test("footer logo is enlarged and editorial motion respects reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  const logoBox = await page.locator(".mises-footer__logo-img").boundingBox();
  expect(logoBox).not.toBeNull();
  expect(logoBox!.height).toBeGreaterThanOrEqual(75);

  const quote = page.locator(".quote-band--portal");
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toHaveAttribute("data-reveal-state", "visible");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/motion-ready/);
  const revealOpacity = await page
    .locator("[data-reveal]")
    .first()
    .evaluate((el) => getComputedStyle(el).opacity);
  expect(revealOpacity).toBe("1");
});

test("home layout stays aligned and overflow-free when ad slots are hidden", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  // Confirma que os 4 slots existem com data-ad-slot estável.
  await expect(page.locator("[data-ad-slot]")).toHaveCount(4);

  const scenarios = [
    ["ad-leaderboard-retiros", "ad-portrait-semana-jovem"],
    ["ad-frentes-hallel"],
    [
      "ad-leaderboard-retiros",
      "ad-portrait-semana-jovem",
      "ad-frentes-hallel",
      "ad-closing-www",
    ],
  ];

  for (const vp of [
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    for (const hiddenIds of scenarios) {
      await page.evaluate((ids) => {
        document.querySelectorAll("[data-ad-slot]").forEach((el) => {
          (el as HTMLElement).style.display = ids.includes(
            el.getAttribute("data-ad-slot") ?? "",
          )
            ? "none"
            : "";
        });
      }, hiddenIds);

      const layout = await page.evaluate(() => {
        const main = document.querySelector(".portal-journal__main");
        const rail = document.querySelector(".portal-journal__rail");
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          mainBottom: main
            ? Math.round(main.getBoundingClientRect().bottom)
            : 0,
          railBottom: rail
            ? Math.round(rail.getBoundingClientRect().bottom)
            : 0,
        };
      });

      expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
      if (vp.width >= 960) {
        expect(
          Math.abs(layout.mainBottom - layout.railBottom),
        ).toBeLessThanOrEqual(4);
      }
    }
  }
});

test("caminho puzzle gallery keeps natural aspect ratio within 0.01 and aligned row heights", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/caminho.html", { waitUntil: "domcontentloaded" });

  const album = page.locator(".caminho-album");
  await album.scrollIntoViewIfNeeded();

  // Aguarda todas as imagens do álbum carregarem (loading="lazy").
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const imgs = Array.from(
          document.querySelectorAll<HTMLImageElement>(
            ".caminho-album__item img",
          ),
        );
        return (
          imgs.length === 6 &&
          imgs.every((img) => img.complete && img.naturalWidth > 0)
        );
      }),
    )
    .toBe(true);

  const metrics = await page.evaluate(() => {
    const rows = Array.from(
      document.querySelectorAll<HTMLElement>(".caminho-album__row"),
    );
    return rows.map((row) => {
      const items = Array.from(
        row.querySelectorAll<HTMLElement>(".caminho-album__item"),
      );
      return items.map((item) => {
        const img = item.querySelector<HTMLImageElement>("img")!;
        const rect = item.getBoundingClientRect();
        return {
          alt: img.alt,
          height: rect.height,
          renderedRatio: rect.width / rect.height,
          naturalRatio: img.naturalWidth / img.naturalHeight,
        };
      });
    });
  });

  expect(metrics).toHaveLength(2);
  for (const row of metrics) {
    const heights = row.map((item) => item.height);
    const maxDiffHeight = Math.max(...heights) - Math.min(...heights);
    expect(maxDiffHeight).toBeLessThanOrEqual(2);

    for (const item of row) {
      expect(
        Math.abs(item.renderedRatio - item.naturalRatio),
        `${item.alt}: rendered=${item.renderedRatio.toFixed(4)} natural=${item.naturalRatio.toFixed(4)}`,
      ).toBeLessThanOrEqual(0.01);
    }
  }
});

test("events page shows prominent featured banner, fixed-size banner cards, and editorial detail page", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const url = msg.location().url;
    const isAbortedExternal =
      msg.text() === "Failed to load resource: net::ERR_FAILED" &&
      Boolean(url) &&
      !url.startsWith("http://127.0.0.1");
    if (!isAbortedExternal) consoleErrors.push(`${msg.text()} (${url})`);
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  for (const vp of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/eventos.html", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.fonts.ready);

    const metrics = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      return {
        h1Font: h1 ? getComputedStyle(h1).fontFamily : "",
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      };
    });

    expect(metrics.h1Font.toLowerCase()).toContain("montserrat");
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);

    if (vp.width === 1440) {
      const featuredCard = page.locator(
        ".events-featured .event-card--featured",
      );
      await expect(featuredCard).toBeVisible();
      const featuredBox = await featuredCard.boundingBox();
      expect(featuredBox).not.toBeNull();

      const regularCards = page.locator(".events-grid .event-card");
      await expect(regularCards).toHaveCount(3);
      const box0 = await regularCards.nth(0).boundingBox();
      const box1 = await regularCards.nth(1).boundingBox();
      expect(box0).not.toBeNull();
      expect(box1).not.toBeNull();

      expect(featuredBox!.width).toBeGreaterThan(box0!.width * 1.5);
      expect(Math.abs(box0!.width / box0!.height - 16 / 9)).toBeLessThanOrEqual(
        0.04,
      );
      expect(Math.abs(box1!.width / box1!.height - 16 / 9)).toBeLessThanOrEqual(
        0.04,
      );
      expect(Math.abs(box0!.height - box1!.height)).toBeLessThanOrEqual(2);
    }
  }

  for (const vp of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/eventos/retiro-em-destaque.html", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("main")).toHaveCount(1);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
  }

  await expect(
    page.getByRole("heading", { name: "Programação" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Informações importantes" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver no mapa" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    "Data a confirmar até Data a confirmar",
  );

  await page.getByRole("link", { name: "Voltar para eventos" }).click();
  await expect(page).toHaveURL(/\/eventos\.html$/);

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("evento sem título preserva acesso e não reserva espaço", async ({page}) => {
  await page.goto("/eventos.html");
  const link = page.locator('a[href="/eventos/evento-sem-titulo.html"]');
  await expect(link).toHaveAccessibleName(/Livramento/);
  await expect(link.locator(".event-card__fallback-title, .event-card__title")).toHaveCount(0);
  await link.press("Enter");
  await expect(page).toHaveURL(/evento-sem-titulo.html$/);
  await expect(page.locator(".event-detail-title, .event-detail-lead:empty, .event-card__fallback-title")).toHaveCount(0);
  await expect(page).toHaveTitle(/Livramento/);
});

test("o carrossel ativa apenas o destino do slide selecionado", async ({ browser }) => {
  for (const touch of [false, true]) {
    const context = await browser.newContext({hasTouch:touch, reducedMotion:"reduce", viewport:{width:touch?390:1440,height:844}});
    try {
      const page = await context.newPage();
      await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
      await page.goto("/");
      const root = page.locator("[data-home-carousel]");
      await expect(root.locator(".active[data-slide]")).not.toHaveAttribute("href");
      const selector = root.locator('[data-slide-index="2"]');
      if (touch) await selector.tap();
      else await selector.press("Enter");
      const active = root.locator("a.active[data-slide]");
      await expect(active).toBeVisible();
      await expect(active).toHaveAttribute("href", "/hallel.html");
      if (touch) await active.tap();
      else await active.press("Enter");
      await expect(page).toHaveURL(/hallel.html$/);
    } finally { await context.close(); }
  }
});
