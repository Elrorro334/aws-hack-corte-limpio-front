import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import { crearCasosUsoCotizaciones, type CasosUsoCotizaciones } from "../application/casosUso";
import type { Cotizacion } from "../domain/modelos";
import { LONGITUD_MAXIMA_DESCRIPCION } from "../domain/reglas";
import { HttpCotizacionesGateway } from "../infrastructure/HttpCotizacionesGateway";
import { FormularioDescripcion } from "./FormularioDescripcion";
import { useGenerarBorrador } from "./useGenerarBorrador";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function crearCotizacion(): Cotizacion {
  return {
    id: "01JFA1234567890ABCDEFGHJKM",
    estado: "borrador",
    cliente: null,
    descripcion: "2 ventanas",
    partidas: [],
    totales: { subtotal: 1000, ivaTasa: 0.16, iva: 160, total: 1160, moneda: "MXN" },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
  };
}

function crearCasosFalsos(overrides?: Partial<CasosUsoCotizaciones>): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(async () => exito(crearCotizacion())),
    obtenerCotizacion: vi.fn(async () => exito(crearCotizacion())),
    actualizarPartidas: vi.fn(async () => exito(crearCotizacion())),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [] })),
    cambiarArchivo: vi.fn(async () => exito(crearCotizacion())),
    buscarCotizaciones: vi.fn(async () => exito({ cotizaciones: [], revisionCompleta: true })),
    obtenerResumen: vi.fn(),
    ...overrides,
  };
}

describe("FormularioDescripcion (/cotizar)", () => {
  it("CA_001_01_GeneraBorradorMuestraIndicadorYNavegaACotizacion", async () => {
    pushMock.mockReset();
    const user = userEvent.setup();

    let resolver!: (val: ReturnType<typeof exito<Cotizacion>>) => void;
    const generarBorrador = vi.fn(
      () =>
        new Promise<ReturnType<typeof exito<Cotizacion>>>((res) => {
          resolver = res;
        }),
    );
    const casos = crearCasosFalsos({ generarBorrador });

    render(<FormularioDescripcion casosUso={casos} />);

    expect(screen.queryByText(/en el servidor/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ventanas completas" }));
    await user.type(screen.getByLabelText("Cliente"), "Sra. López");

    const boton = screen.getByRole("button", { name: "Generar cotización" });
    await user.click(boton);

    expect(screen.getByRole("status")).toHaveTextContent("Interpretando trabajo");
    expect(boton).toBeDisabled();

    resolver(exito(crearCotizacion()));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/cotizaciones/01JFA1234567890ABCDEFGHJKM");
    });
  });

  it("CA_001_10_ValidaDescripcionVaciaYExcedidaDe2000Caracteres", async () => {
    const user = userEvent.setup();
    const casos = crearCasosFalsos();

    render(<FormularioDescripcion casosUso={casos} />);

    expect(screen.getByLabelText("Cliente")).toHaveValue("");
    expect(screen.getByText(/\(0\/2000 caracteres\)/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Describe el trabajo");
    expect(casos.generarBorrador).not.toHaveBeenCalled();

    const textarea = screen.getByLabelText("Descripción del trabajo");
    await user.type(textarea, "   ");
    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Describe el trabajo");
    expect(casos.generarBorrador).not.toHaveBeenCalled();

    await user.clear(textarea);
    await user.type(textarea, "v");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.clear(textarea);
    await user.click(textarea);
    await user.paste("a".repeat(LONGITUD_MAXIMA_DESCRIPCION));
    expect(screen.getByText(/\(2000\/2000 caracteres\)/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generar cotización" })).not.toBeDisabled();

    await user.type(textarea, "b");
    expect(screen.getByRole("alert")).toHaveTextContent("2000");
    expect(screen.getByRole("button", { name: "Generar cotización" })).toBeDisabled();
    fireEvent.submit(textarea.closest("form")!);
    expect(casos.generarBorrador).not.toHaveBeenCalled();
  });

  it("CA_001_06_Ante503ConservaTextoYReintentaConMismaClaveIdempotencia", async () => {
    pushMock.mockReset();
    const user = userEvent.setup();
    const claves: string[] = [];

    const generarBorrador = vi.fn(async (entrada: { idempotencyKey: string }) => {
      claves.push(entrada.idempotencyKey);
      if (claves.length === 1) {
        return fallo({
          codigo: "COPILOTO_NO_DISPONIBLE",
          mensaje: "El copiloto no está disponible en este momento.",
          solicitudId: "req-503",
        });
      }
      return exito(crearCotizacion());
    });

    const casos = crearCasosFalsos({ generarBorrador });
    render(<FormularioDescripcion casosUso={casos} />);

    const textarea = screen.getByLabelText("Descripción del trabajo");
    await user.type(textarea, "1 ventana fija");
    await user.click(screen.getByRole("button", { name: "Generar cotización" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("El copiloto no está disponible");
    expect(screen.getByRole("alert")).toHaveTextContent("Referencia: req-503");
    expect(textarea).toHaveValue("1 ventana fija");

    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/cotizaciones/01JFA1234567890ABCDEFGHJKM");
    });

    expect(claves).toHaveLength(2);
    expect(claves[0]).toBe(claves[1]);
  });

  it("useGenerarBorrador_TemporizadorCuentaRegresivaYRespaldoUuidSinRandomUUID", async () => {
    vi.useFakeTimers();
    try {
      let consecutivo = 0;
      const randomUUIDMock = vi.fn(
        () => `aaaaaaaa-bbbb-4ccc-8ddd-00000000000${++consecutivo}`,
      );
      vi.stubGlobal("crypto", { randomUUID: randomUUIDMock });

      const claves: string[] = [];
      const generarBorrador = vi
        .fn()
        .mockImplementationOnce(async (e: { idempotencyKey: string }) => {
          claves.push(e.idempotencyKey);
          return fallo({ codigo: "TIEMPO_AGOTADO", mensaje: "Tiempo agotado." });
        })
        .mockImplementationOnce(async (e: { idempotencyKey: string }) => {
          claves.push(e.idempotencyKey);
          return fallo({ codigo: "RED_NO_DISPONIBLE", mensaje: "Sin red." });
        })
        .mockImplementationOnce(async (e: { idempotencyKey: string }) => {
          claves.push(e.idempotencyKey);
          return fallo({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Ocupado." });
        })
        .mockImplementationOnce(async (e: { idempotencyKey: string }) => {
          claves.push(e.idempotencyKey);
          return fallo({ codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Ocupado." });
        })
        .mockImplementationOnce(async (e: { idempotencyKey: string }) => {
          claves.push(e.idempotencyKey);
          return fallo({ codigo: "CONTENIDO_NO_PERMITIDO", mensaje: "Bloqueado." });
        })
        .mockImplementation(async (e: { idempotencyKey: string }) => {
          claves.push(e.idempotencyKey);
          return fallo({ codigo: "LIMITE_EXCEDIDO", mensaje: "Límite alcanzado." });
        });

      const casos = crearCasosFalsos({ generarBorrador });
      const { result, unmount } = renderHook(() => useGenerarBorrador(casos));
      expect(vi.getTimerCount()).toBe(0);

      // 1) TIEMPO_AGOTADO -> siguiente envío sin esReintento pero con espacios extra reusa clave #1
      await act(async () => {
        await result.current.enviar("1 ventana", "Ana");
      });
      expect(claves[0]).toBe("aaaaaaaa-bbbb-4ccc-8ddd-000000000001");
      expect(randomUUIDMock).toHaveBeenCalledTimes(1);

      // 2) Tras TIEMPO_AGOTADO, misma firma con espacios -> reusa #1, responde RED_NO_DISPONIBLE
      await act(async () => {
        await result.current.enviar("  1 ventana  ", "  Ana  ");
      });
      expect(claves[1]).toBe(claves[0]);
      expect(randomUUIDMock).toHaveBeenCalledTimes(1);

      // 3) Tras RED_NO_DISPONIBLE, misma firma sin esReintento -> reusa #1, responde COPILOTO_NO_DISPONIBLE
      await act(async () => {
        await result.current.enviar("1 ventana", "Ana");
      });
      expect(claves[2]).toBe(claves[0]);
      expect(randomUUIDMock).toHaveBeenCalledTimes(1);

      // 4) Cambiar solo la descripción genera clave nueva (#2)
      await act(async () => {
        await result.current.enviar("2 ventanas", "Ana");
      });
      expect(claves[3]).toBe("aaaaaaaa-bbbb-4ccc-8ddd-000000000002");
      expect(randomUUIDMock).toHaveBeenCalledTimes(2);

      // 5) Cambiar solo el cliente (undefined) genera clave nueva (#3) y responde CONTENIDO_NO_PERMITIDO
      await act(async () => {
        await result.current.enviar("2 ventanas");
      });
      expect(claves[4]).toBe("aaaaaaaa-bbbb-4ccc-8ddd-000000000003");
      expect(randomUUIDMock).toHaveBeenCalledTimes(3);

      // Ahora con fallback manual (sin crypto.randomUUID): verifica octetos 0x00 y 0xff
      const getRandomValues = vi
        .fn((arr: Uint8Array) => {
          arr.fill(0xff);
          return arr;
        })
        .mockImplementationOnce((arr: Uint8Array) => {
          arr.fill(0xff);
          return arr;
        })
        .mockImplementationOnce((arr: Uint8Array) => {
          arr.fill(0x00);
          return arr;
        });
      vi.stubGlobal("crypto", { getRandomValues });

      // Tras CONTENIDO_NO_PERMITIDO (no reintentable), incluso esReintento=true genera clave nueva porque se invalidó
      await act(async () => {
        await result.current.enviar("2 ventanas", undefined, true);
      });
      expect(claves[5]).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
      expect(result.current.esperaSegundos).toBe(5);
      expect(result.current.error?.mensaje).toBe("Límite alcanzado.");
      expect(vi.getTimerCount()).toBeGreaterThan(0);

      act(() => {
        vi.advanceTimersByTime(4000);
      });
      expect(result.current.esperaSegundos).toBe(1);

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(result.current.esperaSegundos).toBe(0);
      expect(vi.getTimerCount()).toBe(0);

      act(() => {
        result.current.limpiarError();
        result.current.invalidarClave();
      });
      expect(result.current.error).toBeNull();

      await act(async () => {
        await result.current.enviar("2 ventanas");
      });
      expect(claves[6]).toBe("00000000-0000-4000-8000-000000000000");
      expect(result.current.esperaSegundos).toBe(5);
      expect(vi.getTimerCount()).toBeGreaterThan(0);

      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("maneja400_422_429ConRetryAfterYRedireccion401", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const generarBorrador = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({ codigo: "DESCRIPCION_INVALIDA", mensaje: "Error de validación del API." }),
      )
      .mockResolvedValueOnce(
        fallo({ codigo: "CONTENIDO_NO_PERMITIDO", mensaje: "Contenido bloqueado." }),
      )
      .mockResolvedValueOnce(
        fallo({
          codigo: "LIMITE_EXCEDIDO",
          mensaje: "Demasiadas solicitudes.",
          reintentarEnSegundos: 5,
        }),
      )
      .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión." }));

    const casos = crearCasosFalsos({ generarBorrador });
    render(<FormularioDescripcion casosUso={casos} />);

    const textarea = screen.getByLabelText("Descripción del trabajo");
    await user.type(textarea, "ventana");

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Error de validación del API.");

    await user.type(textarea, " x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Contenido bloqueado.");
    expect(textarea).toHaveValue("ventana x");
    await user.type(screen.getByLabelText("Cliente"), "X");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("5 segundos");
    expect(screen.getByRole("button", { name: "Generar cotización" })).toBeDisabled();
  });

  it("ante401_RedirigeALoginConservandoFlujo", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const casos401 = crearCasosFalsos({
      generarBorrador: vi.fn(async () =>
        fallo({ codigo: "NO_AUTENTICADO", mensaje: "Inicia sesión." }),
      ),
    });
    render(<FormularioDescripcion casosUso={casos401} />);
    await user.type(screen.getByLabelText("Descripción del trabajo"), "otra");
    await user.click(screen.getByRole("button", { name: "Generar cotización" }));
    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/api/auth/login?returnTo=/cotizar");
    });
  });

  describe("integración con HttpCotizacionesGateway y MSW", () => {
    const server = setupServer();
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    let originalFetch: typeof globalThis.fetch;

    beforeAll(() => {
      server.listen({ onUnhandledRequest: "error" });
      originalFetch = globalThis.fetch;
      globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === "string" && input.startsWith("/") ? `http://localhost${input}` : input;
        const { signal: _signal, ...rest } = init ?? {};
        void _signal;
        return originalFetch(url, rest);
      }) as typeof fetch;
    });

    afterEach(() => server.resetHandlers());

    afterAll(() => {
      globalThis.fetch = originalFetch;
      server.close();
    });

    function cotizacionApiJson() {
      return {
        id: "01JFA1234567890ABCDEFGHJKM",
        estado: "borrador",
        cliente: null,
        descripcion: "2 ventanas",
        partidas: [],
        totales: { subtotal: 1000, ivaTasa: 0.16, iva: 160, total: 1160, moneda: "MXN" },
        creadaEn: "2026-12-12T10:00:00Z",
        actualizadaEn: null,
      };
    }

    it("reusaUuidEnReintento_y_GeneraClaveNuevaAlCambiarDescripcionOCliente", async () => {
      pushMock.mockReset();
      const user = userEvent.setup();
      const claves: string[] = [];

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", ({ request }) => {
          const clave = request.headers.get("Idempotency-Key") ?? "";
          claves.push(clave);
          if (claves.length === 1) {
            return HttpResponse.json(
              { codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Copiloto ocupado." },
              { status: 503 },
            );
          }
          if (claves.length === 2) {
            return HttpResponse.json(
              { codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Sigue ocupado." },
              { status: 503 },
            );
          }
          return HttpResponse.json(cotizacionApiJson(), { status: 201 });
        }),
      );

      const casos = crearCasosUsoCotizaciones(new HttpCotizacionesGateway(5000));
      render(<FormularioDescripcion casosUso={casos} />);

      const textarea = screen.getByLabelText("Descripción del trabajo");
      const clienteInput = screen.getByLabelText("Cliente");

      await user.type(textarea, "2 ventanas corredizas");
      await user.click(screen.getByRole("button", { name: "Generar cotización" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Copiloto ocupado.");

      await user.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Sigue ocupado.");

      await user.type(textarea, " linea 2");
      await user.click(screen.getByRole("button", { name: "Generar cotización" }));

      await waitFor(() => {
        expect(pushMock).toHaveBeenCalledWith("/cotizaciones/01JFA1234567890ABCDEFGHJKM");
      });

      expect(claves).toHaveLength(3);
      expect(claves[0]).toMatch(UUID_RE);
      expect(claves[1]).toBe(claves[0]);
      expect(claves[2]).toMatch(UUID_RE);
      expect(claves[2]).not.toBe(claves[0]);

      // Al cambiar el cliente tras un 503 también genera una clave nueva
      claves.length = 0;
      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", ({ request }) => {
          const clave = request.headers.get("Idempotency-Key") ?? "";
          claves.push(clave);
          if (claves.length === 1) {
            return HttpResponse.json(
              { codigo: "COPILOTO_NO_DISPONIBLE", mensaje: "Reintenta." },
              { status: 503 },
            );
          }
          return HttpResponse.json(cotizacionApiJson(), { status: 201 });
        }),
      );

      await user.click(screen.getByRole("button", { name: "Generar cotización" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Reintenta.");
      await user.type(clienteInput, "Arq. Soto");
      await user.click(screen.getByRole("button", { name: "Generar cotización" }));
      await waitFor(() => expect(claves).toHaveLength(2));
      expect(claves[1]).not.toBe(claves[0]);
    });

    it("maneja409IdempotenciaEnConflicto_y_429ConYSinRetryAfter", async () => {
      pushMock.mockReset();
      const user = userEvent.setup();
      const claves: string[] = [];

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", ({ request }) => {
          claves.push(request.headers.get("Idempotency-Key") ?? "");
          if (claves.length === 1) {
            return HttpResponse.json(
              { codigo: "IDEMPOTENCIA_EN_CONFLICTO", mensaje: "Backend msg", solicitudId: "req-409" },
              { status: 409 },
            );
          }
          if (claves.length === 2) {
            return HttpResponse.json(
              { codigo: "LIMITE_EXCEDIDO", mensaje: "Cuota excedida." },
              { status: 429, headers: { "Retry-After": "12" } },
            );
          }
          return HttpResponse.json({ message: "Too Many Requests" }, { status: 429 });
        }),
      );

      const casos = crearCasosUsoCotizaciones(new HttpCotizacionesGateway(5000));
      render(<FormularioDescripcion casosUso={casos} />);

      await user.type(screen.getByLabelText("Descripción del trabajo"), "1 puerta abatible");
      await user.click(screen.getByRole("button", { name: "Generar cotización" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Esta solicitud ya se está procesando o cambió; intenta de nuevo",
      );
      expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Generar cotización" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("12 segundos");
      expect(claves).toHaveLength(2);
      expect(claves[1]).not.toBe(claves[0]);
    });

    it("maneja429SinRetryAfterUsando5Segundos", async () => {
      const user = userEvent.setup();

      server.use(
        http.post("http://localhost/api/cotizaciones/borradores", () =>
          HttpResponse.json({ message: "Too Many Requests" }, { status: 429 }),
        ),
      );

      const casos = crearCasosUsoCotizaciones(new HttpCotizacionesGateway(5000));
      render(<FormularioDescripcion casosUso={casos} />);

      await user.type(screen.getByLabelText("Descripción del trabajo"), "1 cancel");
      await user.click(screen.getByRole("button", { name: "Generar cotización" }));

      const alerta = await screen.findByRole("alert");
      expect(alerta).toHaveTextContent("5 segundos");
      expect(screen.getByRole("button", { name: "Generar cotización" })).toBeDisabled();
    });
  });
});
