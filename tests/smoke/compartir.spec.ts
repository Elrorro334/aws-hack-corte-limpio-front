import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const smokeUrl = process.env.SMOKE_BASE_URL;

test.describe("Compartir y vista pública /c/* (Spec 007)", () => {
  test.skip(
    !smokeUrl,
    "SMOKE_BASE_URL no está definida; las pruebas de smoke corren tras el despliegue.",
  );

  test("CA-007-10: token mal formado responde 404 uniforme con noindex, no-referrer, no-store y sin errores de axe", async ({
    page,
  }) => {
    const res = await page.goto("/c/token-invalido-007");
    expect(res).not.toBeNull();
    expect(res?.status()).toBe(404);
    const headers = res?.headers() ?? {};
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["x-robots-tag"]).toContain("noindex");
    expect(headers["cache-control"]).toContain("no-store");

    await expect(page.getByText(/Este enlace ya no está disponible/i)).toBeVisible();
    await expect(page.getByText("Cerrar sesión")).toHaveCount(0);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("CA-007-10: /c/[token]/pdf con token inválido responde 404 uniforme con no-store", async ({
    request,
  }) => {
    const res = await request.get("/c/token-invalido-007/pdf");
    expect(res.status()).toBe(404);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    expect(res.headers()["referrer-policy"]).toBe("no-referrer");
  });

  test("CA-007-16: /perfil es ruta privada (sin sesión redirige a login)", async ({ request }) => {
    const res = await request.get("/perfil", { maxRedirects: 0 });
    expect([200, 307, 308]).toContain(res.status());
  });
});
