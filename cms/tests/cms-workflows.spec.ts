import { expect, test, type Page } from "@playwright/test";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const MEDIA_ASSET = {
  id: "20000000-0000-4000-8000-000000000010",
  storageKey: "eventos/retiro-2027.png",
  publicUrl: "https://media.servosdoespiritosanto.com/eventos/retiro-2027.png",
  folder: "eventos",
  kind: "image",
  mimeType: "image/png",
  sizeBytes: 120,
  width: 1280,
  height: 720,
  durationMs: null,
  altDefault: "Capa Retiro Jovem 2027",
  status: "ready",
  createdAt: "2026-12-21T16:00:00.000Z",
};

const OWNER_USER = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Responsável Missão",
  email: "owner@servosdoespiritosanto.com",
  role: "owner",
};

function attachErrorGuards(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (!text.includes("favicon")) consoleErrors.push(text);
    }
  });
  return { consoleErrors, pageErrors };
}

async function assertNoOverflow(page: Page, label: string) {
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow, `${label} overflow at ${vp.width}x${vp.height}`).toBe(
      false,
    );
  }
}

test.beforeEach(async ({ page }) => {
  const email = process.env.E2E_AUTH_EMAIL?.trim();
  const password = process.env.E2E_AUTH_PASSWORD?.trim();
  test.skip(
    !email || !password,
    "Requer credenciais de teste (E2E_AUTH_EMAIL/E2E_AUTH_PASSWORD) após guarda server-side AUD-06.",
  );
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel(/e-?mail/i).fill(email!);
  await page.getByLabel(/senha/i).fill(password!);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForURL((url) => url.pathname !== "/login");
});

test("toggles ad visibility, updates pending count, and persists across reload", async ({
  page,
}) => {
  const errors = attachErrorGuards(page);
  const adState = {
    id: "ad-leaderboard-retiros",
    pageKey: "home",
    label: "Superbanner Retiros",
    format: "leaderboard",
    isVisible: true,
    publishedIsVisible: true,
    mediaId: MEDIA_ASSET.id,
    media: {
      id: MEDIA_ASSET.id,
      publicUrl: MEDIA_ASSET.publicUrl,
      width: 1200,
      height: 400,
      altDefault: "Arte Retiros",
    },
    alt: "Arte Retiros",
    ariaLabel: "Abrir Chácara São José",
    href: "/cessao.html",
    external: false,
    objectPosition: "50% 50%",
    startsAt: null,
    endsAt: null,
    hasUnpublishedChanges: false,
    updatedAt: "2026-12-21T16:00:00.000Z",
  };

  await page.route("https://media.servosdoespiritosanto.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG }),
  );
  await page.route("**/api/v1/admin/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: OWNER_USER }),
    }),
  );
  await page.route("**/api/v1/admin/overview", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        overview: {
          pendingCount: adState.hasUnpublishedChanges ? 1 : 0,
          pendingBlocks: [],
          pendingAds: adState.hasUnpublishedChanges
            ? [
                {
                  id: adState.id,
                  label: adState.label,
                  isVisible: adState.isVisible,
                  updatedAt: adState.updatedAt,
                },
              ]
            : [],
          activeAdsCount: adState.isVisible ? 1 : 0,
          totalAdsCount: 1,
          publishedEventsCount: 0,
          lastPublishJob: null,
        },
      }),
    }),
  );
  await page.route("**/api/v1/admin/ads", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ads: [adState] }),
    }),
  );
  await page.route("**/api/v1/admin/ads/ad-leaderboard-retiros", (route) => {
    const body = route.request().postDataJSON() as { isVisible?: boolean };
    if (typeof body.isVisible === "boolean") {
      adState.isVisible = body.isVisible;
      adState.hasUnpublishedChanges = true;
      adState.updatedAt = new Date().toISOString();
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ad: adState }),
    });
  });

  await page.goto("/anuncios", { waitUntil: "networkidle" });
  await expect(page.getByText("Tudo publicado")).toBeVisible();

  const toggle = page.getByRole("switch").first();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await expect(
    page.getByText("1 alteração pendente"),
  ).toBeVisible();

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("switch").first()).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await assertNoOverflow(page, "/anuncios");

  expect(errors.pageErrors).toEqual([]);
  expect(errors.consoleErrors).toEqual([]);
});

test("edits page block, publishes via global dialog, and records history", async ({
  page,
}) => {
  const errors = attachErrorGuards(page);
  const citacao = {
    id: "50000000-0000-4000-8000-000000000001",
    pageKey: "home",
    blockKey: "citacao",
    schemaVersion: 1,
    draftData: {
      opening: "Abertura inicial",
      middle: "Meio inicial",
      highlight: "Destaque inicial",
      closing: "Fechamento inicial",
      cite: "— Autor inicial",
    },
    publishedData: {
      opening: "Abertura inicial",
      middle: "Meio inicial",
      highlight: "Destaque inicial",
      closing: "Fechamento inicial",
      cite: "— Autor inicial",
    },
    hasUnpublishedChanges: false,
    updatedAt: "2026-12-21T16:00:00.000Z",
    publishedAt: "2026-12-21T16:00:00.000Z",
  };
  const jobs: Array<Record<string, unknown>> = [];
  const auditLogs: Array<Record<string, unknown>> = [];

  await page.route("**/api/v1/admin/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: OWNER_USER }),
    }),
  );
  await page.route("**/api/v1/admin/overview", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        overview: {
          pendingCount: citacao.hasUnpublishedChanges ? 1 : 0,
          pendingBlocks: citacao.hasUnpublishedChanges
            ? [
                {
                  pageKey: "home",
                  blockKey: "citacao",
                  updatedAt: citacao.updatedAt,
                },
              ]
            : [],
          pendingAds: [],
          activeAdsCount: 4,
          totalAdsCount: 4,
          publishedEventsCount: 1,
          lastPublishJob: jobs[0] ?? null,
        },
      }),
    }),
  );
  await page.route("**/api/v1/admin/pages/home", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ blocks: [citacao] }),
    }),
  );
  await page.route("**/api/v1/admin/pages/home/blocks/citacao", (route) => {
    const body = route.request().postDataJSON() as typeof citacao.draftData;
    citacao.draftData = body;
    citacao.hasUnpublishedChanges = true;
    citacao.updatedAt = new Date().toISOString();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ block: citacao }),
    });
  });
  await page.route("**/api/v1/admin/publish", (route) => {
    const now = new Date().toISOString();
    citacao.publishedData = structuredClone(citacao.draftData);
    citacao.hasUnpublishedChanges = false;
    citacao.publishedAt = now;
    const job = {
      id: "40000000-0000-4000-8000-000000000001",
      idempotencyKey: "idem-e2e-1",
      triggerSource: "manual",
      status: "triggered",
      externalDeployId: "deploy-e2e-1",
      errorSummary: null,
      changesCount: 1,
      triggeredBy: OWNER_USER.id,
      triggeredByName: OWNER_USER.name,
      createdAt: now,
      completedAt: now,
    };
    jobs.unshift(job);
    auditLogs.unshift({
      id: "audit-1",
      actorId: OWNER_USER.id,
      actorName: OWNER_USER.name,
      action: "site.publish.triggered",
      entityType: "publish",
      entityId: job.id,
      requestId: "req-e2e-1",
      metadata: { changesCount: 1 },
      createdAt: now,
    });
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        job,
        replayed: false,
        debounced: false,
        retryAfterSeconds: 0,
      }),
    });
  });
  await page.route("**/api/v1/admin/publish/jobs", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ jobs, auditLogs }),
    }),
  );

  await page.goto("/paginas/home", { waitUntil: "networkidle" });
  await page.getByLabel(/Autoria/i).fill("— Evangelii Nuntiandi");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(
    page.getByText("1 alteração pendente"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Publicar no Site" }).first().click();
  await expect(
    page.getByRole("dialog").getByText("Página Inicial · Citação"),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirmar publicação" })
    .click();
  await expect(page.getByText("Tudo publicado")).toBeVisible();

  await page.goto("/historico", { waitUntil: "networkidle" });
  await expect(page.getByText("1 alteração")).toBeVisible();
  await assertNoOverflow(page, "/historico");

  expect(errors.pageErrors).toEqual([]);
  expect(errors.consoleErrors).toEqual([]);
});

test("simulates media upload on /midia and displays uploaded asset", async ({
  page,
}) => {
  const errors = attachErrorGuards(page);
  const mediaItems: Array<typeof MEDIA_ASSET> = [];

  await page.route("https://media.servosdoespiritosanto.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG }),
  );
  await page.route("https://r2-mock.servosdoespiritosanto.com/**", (route) =>
    route.fulfill({ status: 200, body: "" }),
  );
  await page.route("**/api/v1/admin/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: OWNER_USER }),
    }),
  );
  await page.route("**/api/v1/admin/overview", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        overview: {
          pendingCount: 0,
          pendingBlocks: [],
          pendingAds: [],
          activeAdsCount: 4,
          totalAdsCount: 4,
          publishedEventsCount: 0,
          lastPublishJob: null,
        },
      }),
    }),
  );
  await page.route("**/api/v1/admin/media**", (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/v1/admin/media/presign") {
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          mediaId: MEDIA_ASSET.id,
          uploadUrl: "https://r2-mock.servosdoespiritosanto.com/upload.png",
          storageKey: MEDIA_ASSET.storageKey,
          publicUrl: MEDIA_ASSET.publicUrl,
          expiresIn: 300,
        }),
      });
    }
    if (pathname === "/api/v1/admin/media/confirm") {
      mediaItems.unshift(MEDIA_ASSET);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ media: MEDIA_ASSET }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: mediaItems, nextCursor: null }),
    });
  });

  await page.goto("/midia", { waitUntil: "networkidle" });
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles({
    name: "retiro-2027.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });

  await expect(page.getByText(/1280\s*[×x]\s*720/)).toBeVisible();
  await assertNoOverflow(page, "/midia");

  expect(errors.pageErrors).toEqual([]);
  expect(errors.consoleErrors).toEqual([]);
});

test("runs full event CRUD lifecycle with MediaPicker on desktop and mobile", async ({
  page,
}) => {
  const errors = attachErrorGuards(page);
  const store: Array<Record<string, unknown>> = [];
  let seq = 1;

  await page.route("https://media.servosdoespiritosanto.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG }),
  );
  await page.route("**/api/v1/admin/me", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: OWNER_USER }),
    }),
  );
  await page.route("**/api/v1/admin/overview", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        overview: {
          pendingCount: 0,
          pendingBlocks: [],
          pendingAds: [],
          activeAdsCount: 4,
          totalAdsCount: 4,
          publishedEventsCount: store.filter(
            (e) => e.status === "published" && !e.deleted,
          ).length,
          lastPublishJob: null,
        },
      }),
    }),
  );
  await page.route("**/api/v1/admin/media**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [MEDIA_ASSET], nextCursor: null }),
    }),
  );
  await page.route("**/api/v1/admin/events**", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    const pathname = url.pathname;

    if (pathname === "/api/v1/admin/events" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: url.searchParams.get("q") === "sem-resultado" ? [] : store.filter((e) => !e.deleted),
          nextCursor: null,
        }),
      });
    }
    if (pathname === "/api/v1/admin/events" && method === "POST") {
      const body = req.postDataJSON() as Record<string, unknown>;
      const id = `30000000-0000-4000-8000-${String(seq++).padStart(12, "0")}`;
      const now = new Date().toISOString();
      const created = {
        ...body,
        id,
        coverMedia: body.coverMediaId ? MEDIA_ASSET : null,
        startsAt: body.startsAt ? `${String(body.startsAt)}T12:00:00.000Z` : null,
        endsAt: body.endsAt ? `${String(body.endsAt)}T12:00:00.000Z` : null,
        displayStartsAt: null,
        displayEndsAt: null,
        registrationStartsAt: null,
        registrationEndsAt: null,
        isFixed: false,
        createdAt: now,
        updatedAt: now,
      };
      store.push(created);
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ event: created }),
      });
    }
    const idMatch = pathname.match(/^\/api\/v1\/admin\/events\/([^/]+)$/);
    if (idMatch) {
      const target = store.find((e) => e.id === idMatch[1] && !e.deleted);
      if (!target) {
        return route.fulfill({ status: 404, body: "{}" });
      }
      if (method === "GET") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ event: target }),
        });
      }
      if (method === "PATCH") {
        Object.assign(target, req.postDataJSON(), {
          updatedAt: new Date().toISOString(),
        });
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ event: target }),
        });
      }
    }
    return route.continue();
  });

  await page.goto("/eventos/novo", { waitUntil: "networkidle" });
  await page.getByLabel("Nome do evento").fill("Encontro E2E 2027");
  await page.getByRole("button", { name: "Escolher capa" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Capa Retiro Jovem 2027/i })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Usar esta mídia" })
    .click();
  await page.getByLabel("Status").selectOption("published");
  await page.getByRole("button", { name: "Criar evento" }).click();
  await page.waitForURL(/\/eventos\/30000000-0000-4000-8000-000000000001/);

  await page.goto("/eventos", { waitUntil: "networkidle" });
  await expect(page.getByText("Encontro E2E 2027").filter({ visible: true })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Buscar eventos" });
  await search.fill("sem-resultado");
  await expect(page.getByText("Nenhum evento encontrado para este filtro.")).toBeVisible();
  await expect(page.getByText("Encontro E2E 2027")).toHaveCount(0);
  await search.clear();
  await expect(page.getByText("Encontro E2E 2027").filter({ visible: true })).toBeVisible();
  await assertNoOverflow(page, "/eventos");

  await page.getByRole("link", { name: "Editar" }).first().click();
  await page.getByLabel("Nome do evento").fill("Encontro E2E Arquivado");
  await page.getByRole("button", { name: "Arquivar" }).click();
  await expect(
    page.locator('[data-slot="alert"]', {
      hasText: "Evento salvo com sucesso.",
    }),
  ).toBeVisible();

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByLabel("Nome do evento")).toHaveValue(
    "Encontro E2E Arquivado",
  );
  await expect(page.getByLabel("Status")).toHaveValue("archived");

  await page.goto("/eventos/novo", { waitUntil: "networkidle" });
  await page.getByLabel("Nome do evento").fill("   ");
  await page.getByRole("button", { name: "Criar evento" }).click();
  await page.waitForURL(/30000000-0000-4000-8000-000000000002/);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByLabel("Nome do evento")).toHaveValue("");
  await expect(page.locator("#event-slug")).toHaveValue(/^evento-[a-f0-9-]{36}$/);

  expect(errors.pageErrors).toEqual([]);
  expect(errors.consoleErrors).toEqual([]);
});
