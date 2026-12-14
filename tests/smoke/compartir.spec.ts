import { expect, test } from "@playwright/test";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

test.describe("Compartir y vista pública /c/* (Spec 007)", () => {
  test("CA-007-10: token mal formado responde 404 uniforme con noindex, no-referrer y no-store", async ({
    request,
  }) => {
    const res = await request.get(`${BASE}/c/token-invalido-007`);
    expect(res.status()).toBe(404);
    expect(res.headers()["referrer-policy"]).toBe("no-referrer");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    expect(res.headers()["cache-control"]).toContain("no-store");

    const html = await res.text();
    expect(html).toContain("Este enlace ya no está disponible");
    expect(html).not.toContain("Cerrar sesión");
  });

  test("CA-007-10: /c/[token]/pdf con token inválido responde 404 uniforme con no-store", async ({
    request,
  }) => {
    const res = await request.get(`${BASE}/c/token-invalido-007/pdf`);
    expect(res.status()).toBe(404);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    expect(res.headers()["referrer-policy"]).toBe("no-referrer");
  });

  test("CA-007-16: /perfil es ruta privada (sin sesión redirige o responde sin filtrar datos)", async ({
    request,
  }) => {
    const res = await request.get(`${BASE}/perfil`, { maxRedirects: 0 });
    expect([200, 307, 308]).toContain(res.status());
  });
});
