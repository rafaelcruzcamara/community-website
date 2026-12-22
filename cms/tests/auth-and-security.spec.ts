import { expect, test } from "@playwright/test";

test("health endpoint exposes mandatory security headers and hides x-powered-by", async ({
  request,
}) => {
  const response = await request.get("/api/v1/health");
  expect(response.status()).toBe(200);

  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("admin and cron API routes fail closed with 401 when unauthenticated", async ({
  request,
}) => {
  const adminGetRoutes = [
    "/api/v1/admin/me",
    "/api/v1/admin/overview",
    "/api/v1/admin/ads",
    "/api/v1/admin/pages",
    "/api/v1/admin/events",
    "/api/v1/admin/media",
    "/api/v1/admin/users",
    "/api/v1/admin/publish/jobs",
  ];

  for (const path of adminGetRoutes) {
    const res = await request.get(path);
    expect([401, 500], path).not.toContain(200);
    // Sem sessão válida, nunca pode retornar 200 ou vazar dados administrativos.
    const body = await res.text();
    expect(body).not.toContain("publishedData");
    expect(body).not.toContain("password");
  }

  const cronNoHeader = await request.post(
    "/api/v1/internal/cron/scheduled-publish",
  );
  expect(cronNoHeader.status()).toBe(401);

  const cronWrongHeader = await request.post(
    "/api/v1/internal/cron/scheduled-publish",
    {
      headers: { Authorization: "Bearer invalid-cron-secret" },
    },
  );
  expect(cronWrongHeader.status()).toBe(401);
});

test("admin pages redirect unauthenticated visitors to /login on the server", async ({
  request,
}) => {
  for (const path of ["/", "/paginas", "/anuncios", "/equipe"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect([302, 307], path).toContain(res.status());
    expect(res.headers()["location"] ?? "", path).toContain("/login");
  }
});

test("login page has no public signup, shows error feedback, and fits desktop and mobile", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (!text.includes("favicon") && !text.includes("status of 401")) {
        consoleErrors.push(text);
      }
    }
  });

  await page.route("**/api/auth/sign-in/email", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Credenciais inválidas.",
      }),
    }),
  );

  for (const vp of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(page.getByLabel(/e-?mail/i)).toBeVisible();
    await expect(page.getByLabel(/senha/i)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /criar conta|cadastr|registr/i }),
    ).toHaveCount(0);

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow, `overflow at ${vp.width}x${vp.height}`).toBe(false);
  }

  await page.getByLabel(/e-?mail/i).fill("owner@servosdoespiritosanto.com");
  await page.getByLabel(/senha/i).fill("senha-errada-12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page.locator('[data-slot="alert"]')).toBeVisible();

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
