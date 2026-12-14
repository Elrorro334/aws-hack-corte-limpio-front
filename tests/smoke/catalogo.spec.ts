import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const URL_BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const SESION_COOKIE = process.env.SMOKE_SESSION_COOKIE;

test.describe("Smoke Spec 006 — Mi catálogo (/catalogo y BFF)", () => {
  test("NFR-006-07: /catalogo sin sesión redirige a login con returnTo", async ({ request }) => {
    const res = await request.get(`${URL_BASE}/catalogo`, { maxRedirects: 0 });
    expect([302, 307]).toContain(res.status());
    const location = res.headers()["location"] ?? "";
    expect(location).toContain("/api/auth/login");
    expect(location).toContain("returnTo=%2Fcatalogo");
  });

  test("CA-006-08: GET /api/catalogo/personal sin sesión responde 401 private, no-store", async ({
    request,
  }) => {
    const res = await request.get(`${URL_BASE}/api/catalogo/personal`);
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toBe("private, no-store");
  });

  test("CA-006-07: POST /api/catalogo/materiales y ajustes-masivos con Origin ajeno responden 403", async ({
    request,
  }) => {
    const rMat = await request.post(`${URL_BASE}/api/catalogo/materiales`, {
      headers: {
        Origin: "https://evil.example.com",
        "Content-Type": "application/json",
      },
      data: { categoria: "vidrio", nombre: "Claro", precioUnitario: 300 },
    });
    expect(rMat.status()).toBe(403);
    expect(rMat.headers()["cache-control"]).toBe("private, no-store");

    const rAj = await request.post(`${URL_BASE}/api/catalogo/ajustes-masivos`, {
      headers: {
        Origin: "https://evil.example.com",
        "Content-Type": "application/json",
        "Idempotency-Key": "11111111-1111-4111-8111-111111111111",
      },
      data: { categoria: "perfil", porcentaje: 8 },
    });
    expect(rAj.status()).toBe(403);
    expect(rAj.headers()["cache-control"]).toBe("private, no-store");
  });

  test("CA-006-09: /catalogo autenticado pasa axe y 375 px sin desbordamiento ni errores CSP", async ({
    page,
    context,
  }) => {
    test.skip(!SESION_COOKIE, "Requiere SMOKE_SESSION_COOKIE de sesión autenticada.");

    const baseUrl = new URL(URL_BASE);
    await context.addCookies([
      {
        name: baseUrl.protocol === "https:" ? "__Host-corte-limpio-sesion" : "corte-limpio-sesion",
        value: SESION_COOKIE!,
        domain: baseUrl.hostname,
        path: "/",
        httpOnly: true,
        secure: baseUrl.protocol === "https:",
      },
    ]);

    const violacionesCsp: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && msg.text().toLowerCase().includes("content security policy")) {
        violacionesCsp.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${URL_BASE}/catalogo`, { waitUntil: "networkidle" });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(violacionesCsp).toEqual([]);

    const resultadosAxe = await new AxeBuilder({ page }).analyze();
    expect(resultadosAxe.violations).toEqual([]);
  });
});
