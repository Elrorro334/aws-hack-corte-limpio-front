// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { HttpCatalogoGateway } from "./HttpCatalogoGateway";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function instalarBaseLocal(
  onFetch?: (url: string, init?: RequestInit) => void,
): () => void {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === "string" ? input : input.toString();
    onFetch?.(urlStr, init);
    const url =
      typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
    return originalFetch(url, init);
  }) as typeof fetch;
  return () => {
    globalThis.fetch = originalFetch;
  };
}

describe("catalogo/infrastructure/HttpCatalogoGateway (MSW)", () => {
  it("ejecutaTodosLosEndpointsConCuerposExactosEncabezadosY204", async () => {
    const inits: Array<{ url: string; method?: string; contentType?: string }> = [];
    const restaurar = instalarBaseLocal((url, init) => {
      const headers = init?.headers as Record<string, string> | undefined;
      inits.push({ url, method: init?.method, contentType: headers?.["Content-Type"] });
    });
    try {
      const registro: Array<{
        metodo: string;
        url: string;
        cuerpo?: unknown;
        contentType?: string | null;
        idemp?: string | null;
      }> = [];
      let refreshCalls = 0;
      server.use(
        http.post("http://localhost/api/auth/refresh", () => {
          refreshCalls += 1;
          return HttpResponse.json({ renovada: true });
        }),
        http.get("http://localhost/api/catalogo/personal", ({ request }) => {
          registro.push({ metodo: request.method, url: request.url });
          return HttpResponse.json({
            materiales: [],
            limites: { propios: 0, maximoPropios: 200 },
          });
        }),
        http.post("http://localhost/api/catalogo/materiales", async ({ request }) => {
          const cuerpo = await request.json();
          registro.push({
            metodo: request.method,
            url: request.url,
            cuerpo,
            contentType: request.headers.get("Content-Type"),
          });
          return HttpResponse.json(
            {
              clave: "nuevo_1",
              nombre: "Nuevo",
              categoria: "vidrio",
              unidad: "m2",
              precioUnitario: 400,
              moneda: "MXN",
              origen: "propio",
              activo: true,
            },
            { status: 201 },
          );
        }),
        http.put("http://localhost/api/catalogo/materiales/vidrio/claro_6mm", async ({ request }) => {
          const cuerpo = await request.json();
          registro.push({
            metodo: request.method,
            url: request.url,
            cuerpo,
            contentType: request.headers.get("Content-Type"),
          });
          return HttpResponse.json({
            clave: "claro_6mm",
            nombre: "Vidrio claro 6 mm",
            categoria: "vidrio",
            unidad: "m2",
            precioUnitario: 420,
            moneda: "MXN",
            origen: "ajustado",
            activo: true,
            precioBase: 350,
          });
        }),
        http.delete("http://localhost/api/catalogo/materiales/vidrio/claro_6mm", ({ request }) => {
          registro.push({ metodo: request.method, url: request.url });
          return new HttpResponse(null, { status: 204 });
        }),
        http.post("http://localhost/api/catalogo/ajustes-masivos", async ({ request }) => {
          const cuerpo = await request.json();
          registro.push({
            metodo: request.method,
            url: request.url,
            cuerpo,
            contentType: request.headers.get("Content-Type"),
            idemp: request.headers.get("Idempotency-Key"),
          });
          return HttpResponse.json({ categoria: "perfil", porcentaje: 8, actualizados: 5 });
        }),
      );

      const gw = new HttpCatalogoGateway(5000);
      expect((await gw.obtenerPersonal()).ok).toBe(true);
      expect((await gw.crearVidrio({ nombre: "Templado 10mm", precioUnitario: 680 })).ok).toBe(true);
      expect(
        (await gw.crearPerfil({ linea: "Eurovent 35", acabado: "Natural", precioUnitario: 310 })).ok,
      ).toBe(true);
      expect(
        (
          await gw.actualizar("vidrio", "claro_6mm", {
            precioUnitario: 420,
            activo: true,
            nombre: "Editado",
          })
        ).ok,
      ).toBe(true);
      expect((await gw.actualizar("vidrio", "claro_6mm", { activo: false })).ok).toBe(true);
      expect((await gw.borrar("vidrio", "claro_6mm")).ok).toBe(true);
      expect(
        (
          await gw.aplicarAjusteMasivo({
            categoria: "perfil",
            porcentaje: 8,
            idempotencyKey: "11111111-1111-4111-8111-111111111111",
          })
        ).ok,
      ).toBe(true);

      expect(refreshCalls).toBe(0);
      expect(inits[0]).toEqual({ url: "/api/catalogo/personal", method: "GET", contentType: undefined });
      expect(registro).toEqual([
        { metodo: "GET", url: "http://localhost/api/catalogo/personal" },
        {
          metodo: "POST",
          url: "http://localhost/api/catalogo/materiales",
          cuerpo: { categoria: "vidrio", nombre: "Templado 10mm", precioUnitario: 680 },
          contentType: "application/json",
        },
        {
          metodo: "POST",
          url: "http://localhost/api/catalogo/materiales",
          cuerpo: {
            categoria: "perfil",
            linea: "Eurovent 35",
            acabado: "Natural",
            precioUnitario: 310,
          },
          contentType: "application/json",
        },
        {
          metodo: "PUT",
          url: "http://localhost/api/catalogo/materiales/vidrio/claro_6mm",
          cuerpo: { precioUnitario: 420, activo: true, nombre: "Editado" },
          contentType: "application/json",
        },
        {
          metodo: "PUT",
          url: "http://localhost/api/catalogo/materiales/vidrio/claro_6mm",
          cuerpo: { activo: false },
          contentType: "application/json",
        },
        { metodo: "DELETE", url: "http://localhost/api/catalogo/materiales/vidrio/claro_6mm" },
        {
          metodo: "POST",
          url: "http://localhost/api/catalogo/ajustes-masivos",
          cuerpo: { categoria: "perfil", porcentaje: 8 },
          contentType: "application/json",
          idemp: "11111111-1111-4111-8111-111111111111",
        },
      ]);
    } finally {
      restaurar();
    }
  });

  it("renuevaUnaVezAnte401YNoReintentaSiRefreshFallaOErrorNoEs401", async () => {
    const restaurar = instalarBaseLocal();
    try {
      let intentos = 0;
      let refreshCalls = 0;
      server.use(
        http.get("http://localhost/api/catalogo/personal", () => {
          intentos += 1;
          if (intentos === 1) {
            return HttpResponse.json(
              { codigo: "NO_AUTENTICADO", mensaje: "Expiró" },
              { status: 401 },
            );
          }
          return HttpResponse.json({
            materiales: [],
            limites: { propios: 0, maximoPropios: 200 },
          });
        }),
        http.post("http://localhost/api/auth/refresh", () => {
          refreshCalls += 1;
          return HttpResponse.json({ renovada: true });
        }),
        http.post("http://localhost/api/catalogo/materiales", () =>
          HttpResponse.json(
            { codigo: "LIMITE_MATERIALES", mensaje: "Tope" },
            { status: 409 },
          ),
        ),
      );

      const gw = new HttpCatalogoGateway(5000);
      expect((await gw.obtenerPersonal()).ok).toBe(true);
      expect(intentos).toBe(2);
      expect(refreshCalls).toBe(1);

      // Error 409 NO debe disparar refresh
      const resLim = await gw.crearVidrio({ nombre: "Claro 8mm", precioUnitario: 400 });
      expect(resLim.ok).toBe(false);
      if (!resLim.ok) {
        expect(resLim.error.codigo).toBe("LIMITE_MATERIALES");
      }
      expect(refreshCalls).toBe(1);

      // Si refresh responde renovada=false, no reintenta
      let intentosNoRenovada = 0;
      server.use(
        http.get("http://localhost/api/catalogo/personal", () => {
          intentosNoRenovada += 1;
          return HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "Expiró" }, { status: 401 });
        }),
        http.post("http://localhost/api/auth/refresh", () => HttpResponse.json({ renovada: false })),
      );
      const resNoRenov = await gw.obtenerPersonal();
      expect(resNoRenov.ok).toBe(false);
      expect(intentosNoRenovada).toBe(1);

      // Si refresh falla con 500, tampoco reintenta
      let intentosErrorRefresh = 0;
      server.use(
        http.get("http://localhost/api/catalogo/personal", () => {
          intentosErrorRefresh += 1;
          return HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "Expiró" }, { status: 401 });
        }),
        http.post("http://localhost/api/auth/refresh", () =>
          HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Fallo" }, { status: 500 }),
        ),
      );
      const resErrRefresh = await gw.obtenerPersonal();
      expect(resErrRefresh.ok).toBe(false);
      expect(intentosErrorRefresh).toBe(1);
    } finally {
      restaurar();
    }
  });
});
