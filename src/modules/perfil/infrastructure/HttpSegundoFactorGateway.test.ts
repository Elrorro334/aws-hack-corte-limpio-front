// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { exito } from "@/shared/core/result";
import { HttpSegundoFactorGateway } from "./HttpSegundoFactorGateway";

const INACTIVO = { disponible: true, activo: false };
const ACTIVO = { disponible: true, activo: true };
const RUTA = "http://localhost/api/cuenta/segundo-factor";
const REFRESH = "http://localhost/api/auth/refresh";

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

describe("perfil/infrastructure/HttpSegundoFactorGateway", () => {
  it("usaElMetodoYCuerpoDeCadaOperacion", async () => {
    const vistas: [string, string][] = [];
    server.use(
      http.all(RUTA, async ({ request }) => {
        vistas.push([request.method, await request.text()]);
        return HttpResponse.json(INACTIVO);
      }),
    );
    const puerto = new HttpSegundoFactorGateway();

    await puerto.obtener();
    await puerto.iniciar();
    await puerto.confirmar("123456");
    await puerto.desactivar();

    expect(vistas).toEqual([
      ["GET", ""],
      ["POST", ""],
      ["PUT", '{"codigo":"123456"}'],
      ["DELETE", ""],
    ]);
  });

  it("renuevaLaSesionUnaVezYReintenta", async () => {
    let intentos = 0;
    let renovada = true;
    server.use(
      http.get(RUTA, () =>
        ++intentos === 1
          ? HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "x" }, { status: 401 })
          : HttpResponse.json(ACTIVO),
      ),
      http.post(REFRESH, () => HttpResponse.json({ renovada })),
    );
    const puerto = new HttpSegundoFactorGateway();

    expect(await puerto.obtener()).toEqual(exito(ACTIVO));
    expect(intentos).toBe(2);

    intentos = 0;
    renovada = false;
    expect((await puerto.obtener()).ok).toBe(false);
    expect(intentos).toBe(1);
  });

  it("enviaJsonAlConfirmarYNoRenuevaPorOtrosErrores", async () => {
    let tipo: string | null = null;
    let renovaciones = 0;
    server.use(
      http.put(RUTA, ({ request }) => {
        tipo = request.headers.get("content-type");
        return HttpResponse.json({ codigo: "CODIGO_INCORRECTO", mensaje: "Mal." }, { status: 400 });
      }),
      http.post(REFRESH, () => {
        renovaciones++;
        return HttpResponse.json({ renovada: true });
      }),
    );

    const res = await new HttpSegundoFactorGateway().confirmar("000000");

    expect(res).toMatchObject({ ok: false, error: { codigo: "CODIGO_INCORRECTO" } });
    expect(tipo).toBe("application/json");
    expect(renovaciones).toBe(0);
  });
});
