import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const smokeUrl = process.env.SMOKE_BASE_URL;

test.describe("Smoke post-despliegue", () => {
  test.skip(!smokeUrl, "SMOKE_BASE_URL no está definida; las pruebas de smoke corren tras el despliegue.");

  test("verifica encabezados de seguridad, redirección de /cotizaciones y /cotizar y accesibilidad en /sesion-cerrada", async ({
    page,
  }) => {
    // /cotizaciones y /cotizar sin sesión en producción redirigen a /api/auth/login conservando los encabezados del middleware
    for (const ruta of ["/cotizaciones", "/cotizar"]) {
      const respRuta = await page.request.get(ruta, { maxRedirects: 0 });
      expect([200, 307]).toContain(respRuta.status());
      const headersRuta = respRuta.headers();
      expect(headersRuta["x-content-type-options"]).toBe("nosniff");
      expect(headersRuta["referrer-policy"]).toBeDefined();
      if (respRuta.status() === 307) {
        expect(headersRuta["location"]).toContain("/api/auth/login");
      }
    }

    const respuesta = await page.goto("/sesion-cerrada");
    expect(respuesta).not.toBeNull();
    expect(respuesta?.status()).toBeLessThan(400);

    const headers = respuesta?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBeDefined();
    expect(headers["content-security-policy"]).toBeDefined();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("los scripts de Next.js llevan el nonce de la CSP y la página hidrata sin violaciones", async ({
    page,
  }) => {
    const violaciones: string[] = [];
    page.on("console", (mensaje) => {
      if (mensaje.type() === "error" && mensaje.text().includes("Content Security Policy")) {
        violaciones.push(mensaje.text());
      }
    });

    const respuesta = await page.goto("/sesion-cerrada");
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);

    const csp = respuesta?.headers()["content-security-policy"] ?? "";
    const nonceCsp = /'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonceCsp).toBeTruthy();

    const noncesScripts = await page.evaluate(() =>
      Array.from(document.querySelectorAll("script"), (script) => script.nonce),
    );
    expect(noncesScripts.length).toBeGreaterThan(0);
    expect(noncesScripts.every((nonce) => nonce === nonceCsp)).toBe(true);
    expect(violaciones).toEqual([]);
  });
});
