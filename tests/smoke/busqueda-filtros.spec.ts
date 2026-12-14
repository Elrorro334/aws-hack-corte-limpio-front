import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const smokeUrl = process.env.SMOKE_BASE_URL;
const smokeSessionCookie = process.env.SMOKE_SESSION_COOKIE;

test.describe("Smoke Spec 005: Búsqueda, filtros y resumen", () => {
  test.skip(
    !smokeUrl,
    "SMOKE_BASE_URL no está definida; las pruebas de smoke corren tras el despliegue.",
  );

  test("CA-005-10: /cotizaciones?estado=completas redirige a login con encabezados, GET resumen da 401 y POST búsquedas con Origin ajeno da 403", async ({
    request,
  }) => {
    const respPagina = await request.get("/cotizaciones?estado=completas", { maxRedirects: 0 });
    expect([200, 307]).toContain(respPagina.status());
    const headersPagina = respPagina.headers();
    expect(headersPagina["x-content-type-options"]).toBe("nosniff");
    expect(headersPagina["content-security-policy"]).toBeDefined();
    if (respPagina.status() === 307) {
      expect(headersPagina["location"]).toContain("/api/auth/login");
    }

    const respResumen = await request.get("/api/cotizaciones/resumen", { maxRedirects: 0 });
    expect(respResumen.status()).toBe(401);
    expect(respResumen.headers()["cache-control"]).toContain("no-store");

    const respBusquedas = await request.post("/api/cotizaciones/busquedas", {
      headers: {
        Origin: "https://atacante.example.com",
        "Content-Type": "application/json",
      },
      data: { q: "martinez" },
      maxRedirects: 0,
    });
    expect(respBusquedas.status()).toBe(403);
    expect(respBusquedas.headers()["cache-control"]).toContain("no-store");
  });

  test("CA-005-12 y CA-005-14: /cotizaciones?estado=completas autenticado cumple nonce CSP, axe con panel abierto/cerrado, 360 px y CLS < 0.1", async ({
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

    await page.addInitScript(() => {
      let clsTotal = 0;
      (window as unknown as { __clsTotal: number }).__clsTotal = 0;
      new PerformanceObserver((lista) => {
        for (const entrada of lista.getEntries()) {
          const layout = entrada as PerformanceEntry & {
            value?: number;
            hadRecentInput?: boolean;
          };
          if (!layout.hadRecentInput && typeof layout.value === "number") {
            clsTotal += layout.value;
            (window as unknown as { __clsTotal: number }).__clsTotal = clsTotal;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    const respuesta = await page.goto("/cotizaciones?estado=completas");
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

    const cls = await page.evaluate(
      () => (window as unknown as { __clsTotal?: number }).__clsTotal ?? 0,
    );
    expect(cls).toBeLessThan(0.1);

    const overflowCerrado = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflowCerrado).toBe(false);

    const axeCerrado = await new AxeBuilder({ page }).analyze();
    expect(axeCerrado.violations).toEqual([]);

    const botonFiltros = page.getByRole("button", { name: /^Filtros/i });
    if (await botonFiltros.isVisible()) {
      await botonFiltros.click();
      const overflowAbierto = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflowAbierto).toBe(false);
      const axeAbierto = await new AxeBuilder({ page }).analyze();
      expect(axeAbierto.violations).toEqual([]);
    }
  });
});
