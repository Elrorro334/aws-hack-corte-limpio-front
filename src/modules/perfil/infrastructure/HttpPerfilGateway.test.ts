// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { crearCasosUsoPerfil } from "../application/casosUso";
import { PLANTILLA_MENSAJE_DEFECTO } from "../domain/reglas";
import { HttpPerfilGateway } from "./HttpPerfilGateway";

const server = setupServer();
let fetchMsw: typeof fetch;

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
  fetchMsw = globalThis.fetch;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
    return fetchMsw(url, init);
  }) as typeof fetch;
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  globalThis.fetch = fetchMsw;
  server.close();
});

const PERFIL_EJEMPLO = {
  nombreTaller: "Aluminios Norte",
  telefono: "5512345678",
  correo: "hola@norte.mx",
  ciudad: "CDMX",
  vigenciaDias: 15,
  condiciones: "50 % anticipo",
  plantillaMensaje: PLANTILLA_MENSAJE_DEFECTO,
  actualizadoEn: "2026-12-13T18:00:00Z",
};

describe("perfil/infrastructure/HttpPerfilGateway (T-004)", () => {
  it("obtienePerfilYMapea404ComoNull", async () => {
    const casos = crearCasosUsoPerfil(new HttpPerfilGateway());

    server.use(http.get("http://localhost/api/perfil", () => HttpResponse.json(PERFIL_EJEMPLO)));
    const ok = await casos.obtenerPerfil();
    expect(ok).toEqual({ ok: true, valor: PERFIL_EJEMPLO });

    server.use(
      http.get("http://localhost/api/perfil", () =>
        HttpResponse.json(
          { codigo: "PERFIL_NO_ENCONTRADO", mensaje: "Sin perfil" },
          { status: 404 },
        ),
      ),
    );
    const vacio = await casos.obtenerPerfil();
    expect(vacio).toEqual({ ok: true, valor: null });

    server.use(
      http.get("http://localhost/api/perfil", () =>
        HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Fallo" }, { status: 500 }),
      ),
    );
    const err = await casos.obtenerPerfil();
    expect(err.ok).toBe(false);
  });

  it("guardaPerfilValidandoAntesDeEnviar", async () => {
    const casos = crearCasosUsoPerfil(new HttpPerfilGateway());
    let cuerpoRecibido: unknown = null;

    server.use(
      http.put("http://localhost/api/perfil", async ({ request }) => {
        cuerpoRecibido = await request.json();
        return HttpResponse.json(PERFIL_EJEMPLO);
      }),
    );

    const invalido = await casos.guardarPerfil({ nombreTaller: "X" });
    expect(invalido.ok).toBe(false);
    expect(cuerpoRecibido).toBeNull();

    const valido = await casos.guardarPerfil({
      nombreTaller: "Aluminios Norte",
      telefono: "55 1234-5678",
      vigenciaDias: 15,
      plantillaMensaje: PLANTILLA_MENSAJE_DEFECTO,
    });
    expect(valido.ok).toBe(true);
    expect(cuerpoRecibido).toMatchObject({
      nombreTaller: "Aluminios Norte",
      telefono: "5512345678",
    });
  });
});
