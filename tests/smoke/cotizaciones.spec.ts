import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const smokeUrl = process.env.SMOKE_BASE_URL;
const smokeSessionCookie = process.env.SMOKE_SESSION_COOKIE;

test.describe("Smoke Spec 004: Mis cotizaciones", () => {
  test.skip(
    !smokeUrl,
    "SMOKE_BASE_URL no está definida; las pruebas de smoke corren tras el despliegue.",
  );

  test("CA-004-12: /cotizaciones sin sesión redirige a login con encabezados de seguridad y sin violaciones CSP", async ({
    page,
  }) => {
    const resp = await page.request.get("/cotizaciones", { maxRedirects: 0 });
    expect([200, 307]).toContain(resp.status());
    const headers = resp.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBeDefined();
    expect(headers["content-security-policy"]).toBeDefined();
    if (resp.status() === 307) {
      expect(headers["location"]).toContain("/api/auth/login");
      expect(headers["location"]).toContain("returnTo=%2Fcotizaciones");
    }

    const violaciones: string[] = [];
    page.on("console", (mensaje) => {
      if (mensaje.type() === "error" && mensaje.text().includes("Content Security Policy")) {
        violaciones.push(mensaje.text());
      }
    });

    await page.goto("/sesion-cerrada");
    await page.waitForLoadState("load");
    expect(violaciones).toEqual([]);
  });

  test("CA-004-10 y CA-004-11: GET /api/cotizaciones sin sesión responde 401 no-store y PUT archivo con Origin ajeno responde 403", async ({
    request,
  }) => {
    const respListado = await request.get("/api/cotizaciones", { maxRedirects: 0 });
    expect(respListado.status()).toBe(401);
    expect(respListado.headers()["cache-control"]).toContain("no-store");

    const respArchivo = await request.put("/api/cotizaciones/01JFA1234567890ABCDEFGHJKM/archivo", {
      headers: {
        Origin: "https://atacante.example.com",
        "Content-Type": "application/json",
      },
      data: { archivada: true },
      maxRedirects: 0,
    });
    expect(respArchivo.status()).toBe(403);
    expect(respArchivo.headers()["cache-control"]).toContain("no-store");
  });

  test("CA-004-12, CA-004-13 y CA-004-18: /cotizaciones autenticado cumple nonce CSP, axe, 360 px y objetivos táctiles de 44 px", async ({
    context,
    page,
  }) => {
    test.skip(
      !smokeSessionCookie,
      "SMOKE_SESSION_COOKIE no está definida; la validación autenticada corre cuando se provee una sesión de smoke.",
    );

    const destino = new URL(smokeUrl!);
    const esHttps = destino.protocol === "https:";
    await context.addCookies([
      {
        name: esHttps ? "__Host-corte-limpio-sesion" : "corte-limpio-sesion",
        value: smokeSessionCookie!,
        url: destino.origin,
        httpOnly: true,
        secure: esHttps,
        sameSite: "Strict",
      },
    ]);

    const violaciones: string[] = [];
    page.on("console", (mensaje) => {
      if (mensaje.type() === "error" && mensaje.text().includes("Content Security Policy")) {
        violaciones.push(mensaje.text());
      }
    });

    const respuesta = await page.goto("/cotizaciones");
    expect(respuesta).not.toBeNull();
    expect(respuesta?.status()).toBe(200);
    await page.waitForLoadState("load");
    await page.waitForTimeout(1000);

    const csp = respuesta?.headers()["content-security-policy"] ?? "";
    const nonceCsp = /'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonceCsp).toBeTruthy();

    const noncesScripts = await page.evaluate(() =>
      Array.from(document.querySelectorAll("script"), (script) => script.nonce),
    );
    expect(noncesScripts.length).toBeGreaterThan(0);
    expect(noncesScripts.every((nonce) => nonce === nonceCsp)).toBe(true);
    expect(violaciones).toEqual([]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    const alturasInsuficientes = await page.evaluate(() =>
      Array.from(document.querySelectorAll("header a, header button, main a, main button"))
        .map((el) => ({
          texto: (el.textContent ?? "").trim(),
          altura: Math.round(el.getBoundingClientRect().height),
        }))
        .filter((item) => item.altura > 0 && item.altura < 44),
    );
    expect(alturasInsuficientes).toEqual([]);

    const isotipo = await page.evaluate(() => {
      const img = document.querySelector<HTMLImageElement>("header img");
      return img ? { cargada: img.complete && img.naturalWidth > 0, w: img.width, h: img.height } : null;
    });
    expect(isotipo).toEqual({ cargada: true, w: 40, h: 40 });

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});
