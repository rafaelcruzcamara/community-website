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
});

test("content, banners, FAQ and final counters work without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await context.route("**/*", (route) => {
    if (new URL(route.request().url()).hostname === "127.0.0.1")
      return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4321/", {
    waitUntil: "domcontentloaded",
  });
  const hallelSlide = page.locator(
    '[data-home-carousel] a[href="/hallel.html"]',
  );
  await expect(hallelSlide).toBeVisible();
  expect(await hallelSlide.evaluate((el) => el.hasAttribute("inert"))).toBe(
    false,
  );
  await page.goto("http://127.0.0.1:4321/caminho.html", {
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
  await page.goto("http://127.0.0.1:4321/cessao.html", {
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

test("donation fields have accessible labels and event dates are stable", async ({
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
  await expect(page.getByLabel("Nome *", { exact: true })).toBeEditable();
  await expect(page.getByLabel("Sobrenome *", { exact: true })).toBeEditable();
  await expect(page.getByLabel("E-mail *", { exact: true })).toHaveAttribute(
    "type",
    "email",
  );
  await expect(page.locator("form")).toHaveAttribute("method", "POST");
  await expect(page.locator("[data-copy-pix]")).toHaveAttribute(
    "type",
    "button",
  );
  const phone = page.getByLabel("WhatsApp", { exact: true });
  await phone.fill("65992237716");
  await expect(phone).toHaveValue("(65) 99223-7716");
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await page.goto("/cessao.html");
  const unsafeBlankLinks = await page
    .locator('a[target="_blank"]:not([rel*="noopener"])')
    .count();
  expect(unsafeBlankLinks).toBe(0);
  await page.goto("/eventos.html");
  await expect(page.locator(".event-card__meta")).toContainText("12/05/2030");
  await page.locator(".event-card").click();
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
