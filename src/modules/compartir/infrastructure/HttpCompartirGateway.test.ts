// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { crearCasosUsoCompartir } from "../application/casosUso";
import { PLANTILLA_DEFECTO } from "../domain/reglas";
import { HttpCompartirGateway } from "./HttpCompartirGateway";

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

const ID = "01JFA1234567890ABCDEFGHJKM";
const TOKEN = "B".repeat(43);

const COMPARTIDO_BASE = {
  token: TOKEN,
  ruta: `/c/${TOKEN}`,
  creadoEn: "2026-12-13T18:00:00Z",
  instantaneaEn: "2026-12-13T18:00:00Z",
  expiraEn: "2026-12-28T23:59:59Z",
  vistas: 3,
  desactualizado: false,
  plantillaMensaje: PLANTILLA_DEFECTO,
  folio: "CL-01JFA123",
  total: 1740,
  moneda: "MXN" as const,
};

describe("compartir/infrastructure/HttpCompartirGateway y casosUso (T-006..T-008)", () => {
  it("cambiarCliente_ValidaLongitudYEnviaPut", async () => {
    const casos = crearCasosUsoCompartir(new HttpCompartirGateway());
    let recibido: unknown = null;

    server.use(
      http.put(`http://localhost/api/cotizaciones/${ID}/cliente`, async ({ request }) => {
        recibido = await request.json();
        return HttpResponse.json({ id: ID, cliente: "Sra. López" });
      }),
    );

    expect((await casos.cambiarCliente(ID, "   ")).ok).toBe(false);
    expect((await casos.cambiarCliente(ID, "X".repeat(121))).ok).toBe(false);
    expect(recibido).toBeNull();

    const ok = await casos.cambiarCliente(ID, "  Sra. López  ");
    expect(ok).toEqual({ ok: true, valor: { id: ID, cliente: "Sra. López" } });
    expect(recibido).toEqual({ cliente: "Sra. López" });
  });

  it("prepararCompartido_CreaSiNoExiste_ActualizaSiDesactualizado_OReutilizaSiVigente", async () => {
    const casos = crearCasosUsoCompartir(new HttpCompartirGateway());
    let puts = 0;

    // 1) No existe (404 ENLACE_NO_ENCONTRADO) -> PUT crea
    server.use(
      http.get(`http://localhost/api/cotizaciones/${ID}/compartido`, () =>
        HttpResponse.json(
          { codigo: "ENLACE_NO_ENCONTRADO", mensaje: "Sin enlace" },
          { status: 404 },
        ),
      ),
      http.put(`http://localhost/api/cotizaciones/${ID}/compartido`, () => {
        puts += 1;
        return HttpResponse.json(COMPARTIDO_BASE);
      }),
    );
    const creado = await casos.prepararCompartido(ID);
    expect(creado).toEqual({
      ok: true,
      valor: { compartido: COMPARTIDO_BASE, actualizado: false },
    });
    expect(puts).toBe(1);

    // 2) Existe pero desactualizado -> PUT actualiza y marca actualizado: true
    server.use(
      http.get(`http://localhost/api/cotizaciones/${ID}/compartido`, () =>
        HttpResponse.json({ ...COMPARTIDO_BASE, desactualizado: true }),
      ),
      http.put(`http://localhost/api/cotizaciones/${ID}/compartido`, () => {
        puts += 1;
        return HttpResponse.json({ ...COMPARTIDO_BASE, desactualizado: false });
      }),
    );
    const actualizado = await casos.prepararCompartido(ID);
    expect(actualizado).toEqual({
      ok: true,
      valor: { compartido: COMPARTIDO_BASE, actualizado: true },
    });
    expect(puts).toBe(2);

    // 3) Existe y vigente -> no hace PUT
    server.use(
      http.get(`http://localhost/api/cotizaciones/${ID}/compartido`, () =>
        HttpResponse.json(COMPARTIDO_BASE),
      ),
    );
    const vigente = await casos.prepararCompartido(ID);
    expect(vigente).toEqual({
      ok: true,
      valor: { compartido: COMPARTIDO_BASE, actualizado: false },
    });
    expect(puts).toBe(2);
  });

  it("nuevoEnlace_ActualizarEnlace_Revocar_y_Propaga409Pendientes", async () => {
    const casos = crearCasosUsoCompartir(new HttpCompartirGateway());
    const cuerposPut: unknown[] = [];

    server.use(
      http.put(`http://localhost/api/cotizaciones/${ID}/compartido`, async ({ request }) => {
        cuerposPut.push(await request.json());
        return HttpResponse.json(COMPARTIDO_BASE);
      }),
      http.delete(
        `http://localhost/api/cotizaciones/${ID}/compartido`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    expect((await casos.actualizarEnlace(ID)).ok).toBe(true);
    expect((await casos.nuevoEnlace(ID)).ok).toBe(true);
    expect(cuerposPut).toEqual([{}, { nuevoEnlace: true }]);
    expect((await casos.revocar(ID)).ok).toBe(true);

    server.use(
      http.get(`http://localhost/api/cotizaciones/${ID}/compartido`, () =>
        HttpResponse.json(
          { codigo: "ENLACE_NO_ENCONTRADO", mensaje: "No" },
          { status: 404 },
        ),
      ),
      http.put(`http://localhost/api/cotizaciones/${ID}/compartido`, () =>
        HttpResponse.json(
          {
            codigo: "COTIZACION_INCOMPLETA",
            mensaje: "Faltan datos.",
            pendientes: [{ tipo: "falta_perfil_taller" }],
          },
          { status: 409 },
        ),
      ),
    );

    const fallo409 = await casos.prepararCompartido(ID);
    expect(fallo409.ok).toBe(false);
    if (!fallo409.ok) {
      expect(fallo409.error.codigo).toBe("COTIZACION_INCOMPLETA");
      expect(fallo409.error.pendientes).toEqual([{ tipo: "falta_perfil_taller" }]);
    }
  });
});
