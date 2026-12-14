// @vitest-environment node
import { http, HttpResponse, delay } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { HttpCotizacionesGateway } from "./HttpCotizacionesGateway";

const COTIZACION_EJEMPLO = {
  id: "01JFA1234567890ABCDEFGHJKM",
  estado: "borrador" as const,
  cliente: "Sra. López",
  descripcion: "2 ventanas corredizas 1.50 x 1.20",
  partidas: [
    {
      id: "part-1",
      tipoPieza: "ventana_corrediza" as const,
      anchoMm: 1500,
      altoMm: 1200,
      cantidad: 2,
      lineaAluminio: "linea_2",
      acabado: "natural",
      vidrio: "claro_6mm",
      notas: null,
      estado: "completa" as const,
      preguntas: [],
      materialesFaltantes: [],
      areaVidrioM2: 3.6,
      metrosLinealesPerfil: 10.8,
      importe: 4500,
    },
  ],
  totales: {
    subtotal: 4500,
    ivaTasa: 0.16,
    iva: 720,
    total: 5220,
    moneda: "MXN" as const,
  },
  creadaEn: "2026-12-12T10:00:00Z",
  actualizadaEn: null,
};

const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("HttpCotizacionesGateway (MSW)", () => {
  it.each([
    { imagenes: undefined, espera: 20_000 },
    { imagenes: [COTIZACION_EJEMPLO.id], espera: 30_000 },
  ])("respeta el plazo de $espera ms al generar un borrador", async ({ imagenes, espera }) => {
    vi.useFakeTimers();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Abortado", "AbortError")));
      }),
    );

    try {
      const operacion = new HttpCotizacionesGateway().generarBorrador({
        descripcion: "Una ventana",
        idempotencyKey: "123e4567-e89b-42d3-a456-426614174000",
        imagenes,
      });
      const senal = fetchMock.mock.calls[0]?.[1]?.signal;
      await vi.advanceTimersByTimeAsync(espera - 1);
      expect(senal?.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(senal?.aborted).toBe(true);
      expect(await operacion).toMatchObject({ ok: false, error: { codigo: "TIEMPO_AGOTADO" } });
    } finally {
      fetchMock.mockRestore();
      vi.useRealTimers();
    }
  });

  it("generarBorrador_201_EnviaIdempotencyKeyYMapeaCotizacion", async () => {
    let headerIdemp: string | null = null;
    let contentType: string | null = null;
    let cuerpoEnviado: unknown = null;
    server.use(
      http.post("http://localhost/api/cotizaciones/borradores", async ({ request }) => {
        headerIdemp = request.headers.get("Idempotency-Key");
        contentType = request.headers.get("Content-Type");
        cuerpoEnviado = await request.json();
        return HttpResponse.json(COTIZACION_EJEMPLO, { status: 201 });
      }),
    );

    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      const gateway = new HttpCotizacionesGateway(5000);
      const res = await gateway.generarBorrador({
        descripcion: "2 ventanas",
        cliente: "Sra. López",
        idempotencyKey: "key-123",
      });

      expect(headerIdemp).toBe("key-123");
      expect(contentType).toBe("application/json");
      expect(cuerpoEnviado).toEqual({ descripcion: "2 ventanas", cliente: "Sra. López" });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.valor).toEqual({ ...COTIZACION_EJEMPLO, archivada: false, archivadaEn: null });
        expect(res.valor.partidas[0]).not.toBe(COTIZACION_EJEMPLO.partidas[0]);
      }

      await gateway.generarBorrador({ descripcion: "sin cliente", idempotencyKey: "key-124" });
      expect(cuerpoEnviado).toEqual({ descripcion: "sin cliente" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("manejaCodigosError_400_404_422_429_503_y_Renovacion401", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      const gateway = new HttpCotizacionesGateway(5000);

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json({ codigo: "DESCRIPCION_INVALIDA", mensaje: "Texto inválido" }, { status: 400 }),
        ),
      );
      const r400 = await gateway.generarBorrador({ descripcion: "x", idempotencyKey: "k1" });
      expect(r400).toEqual({ ok: false, error: { codigo: "DESCRIPCION_INVALIDA", mensaje: "Texto inválido" } });

      server.use(
        http.get("http://localhost/api/cotizaciones/no-existe", () =>
          HttpResponse.json({ codigo: "COTIZACION_NO_ENCONTRADA", mensaje: "No existe" }, { status: 404 }),
        ),
      );
      const r404 = await gateway.obtenerCotizacion("no-existe");
      expect(r404.ok).toBe(false);
      if (!r404.ok) expect(r404.error.codigo).toBe("COTIZACION_NO_ENCONTRADA");

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json({ codigo: "CONTENIDO_NO_PERMITIDO", mensaje: "Bloqueado" }, { status: 422 }),
        ),
      );
      const r422 = await gateway.generarBorrador({ descripcion: "x", idempotencyKey: "k2" });
      if (!r422.ok) expect(r422.error.codigo).toBe("CONTENIDO_NO_PERMITIDO");

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json(
            { codigo: "LIMITE_EXCEDIDO", mensaje: "Espera" },
            { status: 429, headers: { "Retry-After": "12" } },
          ),
        ),
      );
      const r429 = await gateway.generarBorrador({ descripcion: "x", idempotencyKey: "k3" });
      if (!r429.ok) {
        expect(r429.error.codigo).toBe("LIMITE_EXCEDIDO");
        expect(r429.error.reintentarEnSegundos).toBe(12);
      }

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json({ message: "Too Many Requests" }, { status: 429 }),
        ),
      );
      const r429SinHeader = await gateway.generarBorrador({ descripcion: "x", idempotencyKey: "k3b" });
      if (!r429SinHeader.ok) {
        expect(r429SinHeader.error.codigo).toBe("LIMITE_EXCEDIDO");
        expect(r429SinHeader.error.reintentarEnSegundos).toBe(5);
      }

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json(
            {
              codigo: "IDEMPOTENCIA_EN_CONFLICTO",
              mensaje: "Esta clave ya se usó.",
              solicitudId: "req-409",
            },
            { status: 409 },
          ),
        ),
      );
      const r409Idem = await gateway.generarBorrador({ descripcion: "x", idempotencyKey: "k3c" });
      if (!r409Idem.ok) {
        expect(r409Idem.error.codigo).toBe("IDEMPOTENCIA_EN_CONFLICTO");
        expect(r409Idem.error.solicitudId).toBe("req-409");
      }

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Caído" }, { status: 503 }),
        ),
      );
      const r503 = await gateway.generarBorrador({ descripcion: "x", idempotencyKey: "k4" });
      if (!r503.ok) expect(r503.error.codigo).toBe("COPILOTO_NO_DISPONIBLE");

      let intentos = 0;
      server.use(
        http.get("http://localhost/api/catalogo", () => {
          intentos += 1;
          if (intentos === 1) {
            return HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "Expirado" }, { status: 401 });
          }
          return HttpResponse.json({ materiales: [] }, { status: 200 });
        }),
        http.post("http://localhost/api/auth/refresh", () => HttpResponse.json({ renovada: true })),
      );
      const cat = await gateway.obtenerCatalogo();
      expect(cat).toEqual({ ok: true, valor: [] });

      let llamadasCatalogoNoAuth = 0;
      let llamadasRefresh2 = 0;
      server.use(
        http.get("http://localhost/api/catalogo", () => {
          llamadasCatalogoNoAuth += 1;
          return HttpResponse.json({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión" }, { status: 401 });
        }),
        http.post("http://localhost/api/auth/refresh", () => {
          llamadasRefresh2 += 1;
          return HttpResponse.json({ renovada: false }, { status: 200 });
        }),
      );
      const catFallo = await gateway.obtenerCatalogo();
      expect(catFallo.ok).toBe(false);
      if (!catFallo.ok) expect(catFallo.error.codigo).toBe("NO_AUTENTICADO");
      expect(llamadasCatalogoNoAuth).toBe(1);
      expect(llamadasRefresh2).toBe(1);

      let refreshError400 = false;
      server.use(
        http.get("http://localhost/api/catalogo", () =>
          HttpResponse.json({ codigo: "LIMITE_EXCEDIDO", mensaje: "Cuota" }, { status: 429 }),
        ),
        http.post("http://localhost/api/auth/refresh", () => {
          refreshError400 = true;
          return HttpResponse.json({ renovada: true });
        }),
      );
      const cat429 = await gateway.obtenerCatalogo();
      expect(cat429.ok).toBe(false);
      expect(refreshError400).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("actualizarPartidas_200_y_Timeout20s", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      let cuerpoEnviado: unknown = null;
      let putMethod = "";
      let putContentType: string | null = null;
      server.use(
        http.put(`http://localhost/api/cotizaciones/${COTIZACION_EJEMPLO.id}/partidas`, async ({ request }) => {
          putMethod = request.method;
          putContentType = request.headers.get("Content-Type");
          cuerpoEnviado = await request.json();
          return HttpResponse.json(COTIZACION_EJEMPLO, { status: 200 });
        }),
      );

      const gateway = new HttpCotizacionesGateway(5000);
      const ok = await gateway.actualizarPartidas(COTIZACION_EJEMPLO.id, [
        {
          id: "part-1",
          tipoPieza: "ventana_corrediza",
          anchoMm: 1500,
          altoMm: 1200,
          cantidad: 2,
          lineaAluminio: "linea_2",
          acabado: "natural",
          vidrio: "claro_6mm",
          notas: null,
        },
        {
          tipoPieza: "ventana_fija",
          anchoMm: null,
          altoMm: null,
          cantidad: 1,
          lineaAluminio: null,
          acabado: null,
          vidrio: null,
          notas: null,
        },
      ]);
      expect(ok.ok).toBe(true);
      expect(putMethod).toBe("PUT");
      expect(putContentType).toBe("application/json");
      expect(cuerpoEnviado).toEqual({
        partidas: [
          {
            id: "part-1",
            tipoPieza: "ventana_corrediza",
            anchoMm: 1500,
            altoMm: 1200,
            cantidad: 2,
            lineaAluminio: "linea_2",
            acabado: "natural",
            vidrio: "claro_6mm",
            notas: null,
          },
          {
            tipoPieza: "ventana_fija",
            anchoMm: null,
            altoMm: null,
            cantidad: 1,
            lineaAluminio: null,
            acabado: null,
            vidrio: null,
            notas: null,
          },
        ],
      });

      server.use(
        http.get("http://localhost/api/cotizaciones/lenta", async () => {
          await delay(200);
          return HttpResponse.json(COTIZACION_EJEMPLO);
        }),
      );
      const gatewayCorto = new HttpCotizacionesGateway(30);
      const timeoutRes = await gatewayCorto.obtenerCotizacion("lenta");
      expect(timeoutRes.ok).toBe(false);
      if (!timeoutRes.ok) {
        expect(timeoutRes.error).toEqual({
          codigo: "TIEMPO_AGOTADO",
           mensaje: "La solicitud tardó demasiado. Puedes reintentar sin perder tu texto.",
        });
      }

      server.use(
        http.get("http://localhost/api/cotizaciones/texto-plano", () =>
          new HttpResponse("Error interno", { status: 500 }),
        ),
      );
      const plano = await gateway.obtenerCotizacion("texto-plano");
      expect(plano.ok).toBe(false);
      if (!plano.ok) expect(plano.error.codigo).toBe("ERROR_INTERNO");

      server.use(
        http.put(`http://localhost/api/cotizaciones/${COTIZACION_EJEMPLO.id}/partidas`, () =>
          HttpResponse.json({ codigo: "DESCONOCIDO", mensaje: "" }, { status: 409 }),
        ),
      );
      const r409 = await gateway.actualizarPartidas(COTIZACION_EJEMPLO.id, [
        {
          tipoPieza: "ventana_fija",
          anchoMm: null,
          altoMm: null,
          cantidad: 1,
          lineaAluminio: null,
          acabado: null,
          vidrio: null,
          notas: null,
        },
      ]);
      expect(r409.ok).toBe(false);
      if (!r409.ok) expect(r409.error.codigo).toBe("COTIZACION_NO_EDITABLE");

      server.use(
        http.get("http://localhost/api/cotizaciones/red-caida", () => HttpResponse.error()),
      );
      const redCaida = await gateway.obtenerCotizacion("red-caida");
      expect(redCaida.ok).toBe(false);
      if (!redCaida.ok) {
        expect(redCaida.error).toEqual({
          codigo: "RED_NO_DISPONIBLE",
          mensaje: "No se pudo conectar con el servidor. Verifica tu conexión e intenta de nuevo.",
        });
      }

      let catMethod = "";
      let getMethod = "";
      server.use(
        http.get("http://localhost/api/catalogo", ({ request }) => {
          catMethod = request.method;
          return HttpResponse.json({
            materiales: [
              {
                clave: "claro_6mm",
                nombre: "Vidrio claro 6 mm",
                categoria: "vidrio",
                unidad: "m2",
                precioUnitario: 350,
                moneda: "MXN",
              },
            ],
          });
        }),
        http.get("http://localhost/api/cotizaciones/minima", ({ request }) => {
          getMethod = request.method;
          return HttpResponse.json({
            id: "01MIN",
            estado: "borrador",
            descripcion: "min",
            partidas: [
              {
                id: "p0",
                tipoPieza: "vitrina",
                cantidad: 1,
                estado: "incompleta",
                preguntas: ["¿Medidas?"],
                materialesFaltantes: [],
              },
            ],
            totales: { subtotal: 0, ivaTasa: 0.16, iva: 0, total: 0, moneda: "MXN" },
            creadaEn: "2026-12-12T10:00:00Z",
          });
        }),
      );
      const catReal = await gateway.obtenerCatalogo();
      expect(catMethod).toBe("GET");
      expect(catReal).toEqual({
        ok: true,
        valor: [
          {
            clave: "claro_6mm",
            nombre: "Vidrio claro 6 mm",
            categoria: "vidrio",
            unidad: "m2",
            precioUnitario: 350,
            moneda: "MXN",
          },
        ],
      });

      const minima = await gateway.obtenerCotizacion("minima");
      expect(getMethod).toBe("GET");
      expect(minima).toEqual({
        ok: true,
        valor: {
          id: "01MIN",
          estado: "borrador",
          cliente: null,
          descripcion: "min",
          partidas: [
            {
              id: "p0",
              tipoPieza: "vitrina",
              anchoMm: null,
              altoMm: null,
              cantidad: 1,
              lineaAluminio: null,
              acabado: null,
              vidrio: null,
              notas: null,
              estado: "incompleta",
              preguntas: ["¿Medidas?"],
              materialesFaltantes: [],
              areaVidrioM2: null,
              metrosLinealesPerfil: null,
              importe: null,
            },
          ],
          totales: { subtotal: 0, ivaTasa: 0.16, iva: 0, total: 0, moneda: "MXN" },
          creadaEn: "2026-12-12T10:00:00Z",
          actualizadaEn: null,
          archivada: false,
          archivadaEn: null,
        },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("listarCotizaciones_ArmaUrlConLimite20YSoloParametrosPresentesYMapeaResumen", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      const urls: string[] = [];
      const metodos: string[] = [];
      server.use(
        http.get("http://localhost/api/cotizaciones", ({ request }) => {
          urls.push(new URL(request.url).search);
          metodos.push(request.method);
          return HttpResponse.json({
            cotizaciones: [
              {
                id: "01JF0000000000000000000001",
                cliente: null,
                descripcionCorta: "2 ventanas",
                estado: "borrador",
                archivada: false,
                numeroPartidas: 2,
                partidasPendientes: 1,
                total: 3656.32,
                moneda: "MXN",
                creadaEn: "2026-12-13T10:00:00Z",
                actualizadaEn: null,
              },
            ],
            siguienteCursor: "eyJ2IjoxfQ",
          });
        }),
      );

      const gateway = new HttpCotizacionesGateway(5000);
      const r1 = await gateway.listarCotizaciones();
      expect(r1.ok).toBe(true);
      if (r1.ok) {
        expect(r1.valor.cotizaciones).toHaveLength(1);
        expect(r1.valor.cotizaciones[0]?.total).toBe(3656.32);
        expect(r1.valor.siguienteCursor).toBe("eyJ2IjoxfQ");
      }

      await gateway.listarCotizaciones({ archivadas: true, cursor: "cur_1", limite: 15 });
      await gateway.listarCotizaciones({ archivadas: false });

      expect(urls).toEqual([
        "?limite=20",
        "?limite=15&archivadas=true&cursor=cur_1",
        "?limite=20&archivadas=false",
      ]);
      expect(metodos).toEqual(["GET", "GET", "GET"]);

      server.use(
        http.get("http://localhost/api/cotizaciones", () =>
          HttpResponse.json(
            { codigo: "PARAMETROS_INVALIDOS", mensaje: "Parámetros inválidos.", solicitudId: "req-400" },
            { status: 400 },
          ),
        ),
      );
      const rErr = await gateway.listarCotizaciones({ cursor: "malo" });
      expect(rErr).toEqual({
        ok: false,
        error: { codigo: "PARAMETROS_INVALIDOS", mensaje: "Parámetros inválidos.", solicitudId: "req-400" },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("cambiarArchivo_EnviaPutYMapeaArchivadaYArchivadaEn", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      let cuerpoEnviado: unknown = null;
      let metodoArchivo = "";
      let contentTypeArchivo: string | null = null;
      server.use(
        http.put(`http://localhost/api/cotizaciones/${COTIZACION_EJEMPLO.id}/archivo`, async ({ request }) => {
          metodoArchivo = request.method;
          contentTypeArchivo = request.headers.get("Content-Type");
          cuerpoEnviado = await request.json();
          return HttpResponse.json({
            ...COTIZACION_EJEMPLO,
            archivada: true,
            archivadaEn: "2026-12-13T18:00:00Z",
          });
        }),
      );

      const gateway = new HttpCotizacionesGateway(5000);
      const res = await gateway.cambiarArchivo(COTIZACION_EJEMPLO.id, true);

      expect(metodoArchivo).toBe("PUT");
      expect(contentTypeArchivo).toBe("application/json");
      expect(cuerpoEnviado).toEqual({ archivada: true });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.valor.archivada).toBe(true);
        expect(res.valor.archivadaEn).toBe("2026-12-13T18:00:00Z");
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("buscarCotizaciones_EnviaPostConCuerpoEstrictoPropagaAbortSignalYTraduceErrores", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      const cuerpos: unknown[] = [];
      let contentTypeBusq: string | null = null;
      server.use(
        http.post("http://localhost/api/cotizaciones/busquedas", async ({ request }) => {
          contentTypeBusq = request.headers.get("Content-Type");
          cuerpos.push(await request.json());
          return HttpResponse.json({
            cotizaciones: [
              {
                id: "01JF0000000000000000000001",
                cliente: "Martínez",
                descripcionCorta: "2 ventanas",
                estado: "borrador",
                archivada: false,
                numeroPartidas: 1,
                partidasPendientes: 0,
                total: 2500,
                moneda: "MXN",
                creadaEn: "2026-12-13T10:00:00Z",
                actualizadaEn: null,
              },
            ],
            siguienteCursor: "cur-busq",
            revisionCompleta: false,
          });
        }),
      );

      const gateway = new HttpCotizacionesGateway(5000);
      const r1 = await gateway.buscarCotizaciones({
        q: "martinez",
        estado: "por_completar",
        desde: "2026-12-01",
        hasta: "2026-12-13",
        archivadas: false,
        cursor: "cur-0",
        limite: 10,
      });
      expect(r1.ok).toBe(true);
      if (r1.ok) {
        expect(r1.valor.cotizaciones).toHaveLength(1);
        expect(r1.valor.siguienteCursor).toBe("cur-busq");
        expect(r1.valor.revisionCompleta).toBe(false);
      }
      expect(contentTypeBusq).toBe("application/json");
      expect(cuerpos[0]).toEqual({
        q: "martinez",
        estado: "por_completar",
        desde: "2026-12-01",
        hasta: "2026-12-13",
        archivadas: false,
        cursor: "cur-0",
        limite: 10,
      });

      // Valores por defecto cuando se omiten estado, archivadas y limite
      await gateway.buscarCotizaciones({ q: "ventana" });
      expect(cuerpos[1]).toEqual({
        q: "ventana",
        estado: "todas",
        archivadas: false,
        limite: 20,
      });

      // Señal ya abortada cancela sin llamar a red
      const controladorYaAbortado = new AbortController();
      controladorYaAbortado.abort();
      const cancelada = await gateway.buscarCotizaciones({
        q: "algo",
        signal: controladorYaAbortado.signal,
      });
      expect(cancelada).toEqual({
        ok: false,
        error: { codigo: "SOLICITUD_CANCELADA", mensaje: "Solicitud cancelada." },
      });

      // Error 400 se traduce
      server.use(
        http.post("http://localhost/api/cotizaciones/busquedas", () =>
          HttpResponse.json(
            { codigo: "PARAMETROS_INVALIDOS", mensaje: "Filtros inválidos.", solicitudId: "req-b" },
            { status: 400 },
          ),
        ),
      );
      const rErr = await gateway.buscarCotizaciones({ q: "ok" });
      expect(rErr).toEqual({
        ok: false,
        error: { codigo: "PARAMETROS_INVALIDOS", mensaje: "Filtros inválidos.", solicitudId: "req-b" },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("obtenerResumen_EnviaGetYMapeaResumenMensual", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
      return originalFetch(url, init);
    }) as typeof fetch;

    try {
      let metodoResumen = "";
      server.use(
        http.get("http://localhost/api/cotizaciones/resumen", ({ request }) => {
          metodoResumen = request.method;
          return HttpResponse.json({
            activas: 12,
            archivadas: 2,
            porCompletar: 3,
            completo: true,
            mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" },
          });
        }),
      );

      const gateway = new HttpCotizacionesGateway(5000);
      const res = await gateway.obtenerResumen();
      expect(metodoResumen).toBe("GET");
      expect(res).toEqual({
        ok: true,
        valor: {
          activas: 12,
          archivadas: 2,
          porCompletar: 3,
          completo: true,
          mes: { periodo: "2026-12", cotizaciones: 4, totalCotizado: 45000, moneda: "MXN" },
        },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
