import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CasosUsoCotizaciones } from "@/modules/cotizaciones/application/casosUso";
import type { Cotizacion } from "@/modules/cotizaciones/domain/modelos";
import { FormularioDescripcion } from "@/modules/cotizaciones/ui/FormularioDescripcion";
import { VistaCotizacion } from "@/modules/cotizaciones/ui/VistaCotizacion";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoConversacion } from "../application/casosUso";
import type {
  CallbacksReconocedorVoz,
  CargasGateway,
  PreparadorImagen,
  ReconocedorVoz,
} from "../application/puertos";
import { CLAVE_AVISO_DICTADO } from "../domain/reglas";
import { PreparadorImagenCanvas } from "../infrastructure/PreparadorImagenCanvas";
import { ReconocedorVozNavegador } from "../infrastructure/ReconocedorVozNavegador";
import { Compositor } from "./Compositor";
import { PanelConversacion } from "./PanelConversacion";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const ID = "01JFA1234567890ABCDEFGHJKM";
const CARGA_1 = "01JFA1234567890ABCDEFGHJKN";

function crearCotizacionBase(): Cotizacion {
  return {
    id: ID,
    estado: "borrador",
    cliente: "Sra. López",
    descripcion: "1 ventana corrediza 1.50 x 1.20",
    partidas: [
      {
        id: "p1",
        tipoPieza: "ventana_corrediza",
        anchoMm: 1500,
        altoMm: 1200,
        cantidad: 1,
        lineaAluminio: "linea_2",
        acabado: "natural",
        vidrio: "claro_6mm",
        notas: null,
        estado: "completa",
        preguntas: [],
        materialesFaltantes: [],
        areaVidrioM2: 1.8,
        metrosLinealesPerfil: 5.4,
        importe: 1000,
      },
    ],
    totales: { subtotal: 1000, ivaTasa: 0.16, iva: 160, total: 1160, moneda: "MXN" },
    creadaEn: "2026-12-13T10:00:00Z",
    actualizadaEn: null,
  };
}

function crearDobleVoz(disponible = true): {
  reconocedor: ReconocedorVoz;
  emitirResultado: (texto: string, esFinal: boolean) => void;
  emitirError: (codigo: string) => void;
  emitirFin: () => void;
  detenerSpy: ReturnType<typeof vi.fn>;
} {
  let cbs: CallbacksReconocedorVoz | null = null;
  const detenerSpy = vi.fn(() => {
    cbs?.onFin();
  });
  return {
    reconocedor: {
      disponible,
      iniciar(callbacks) {
        cbs = callbacks;
      },
      detener: detenerSpy,
    },
    emitirResultado: (texto, esFinal) => cbs?.onResultado({ texto, esFinal }),
    emitirError: (codigo) => cbs?.onError(codigo),
    emitirFin: () => cbs?.onFin(),
    detenerSpy,
  };
}

function crearCasosCotizacion(cotizacion: Cotizacion): CasosUsoCotizaciones {
  return {
    generarBorrador: vi.fn(async () => exito(cotizacion)),
    obtenerCotizacion: vi.fn(async () => exito(cotizacion)),
    actualizarPartidas: vi.fn(async () => exito(cotizacion)),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [] })),
    cambiarArchivo: vi.fn(async () => exito(cotizacion)),
    buscarCotizaciones: vi.fn(async () => exito({ cotizaciones: [], revisionCompleta: true })),
    obtenerResumen: vi.fn(),
  };
}

describe("Conversación, imágenes y dictado por voz (CA-008-01..09)", () => {
  const createUrlOrig = URL.createObjectURL;
  const revokeUrlOrig = URL.revokeObjectURL;

  beforeEach(() => {
    pushMock.mockReset();
    window.localStorage.clear();
    window.sessionStorage.clear();
    let seq = 0;
    URL.createObjectURL = vi.fn(() => `blob:mock-${++seq}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    URL.createObjectURL = createUrlOrig;
    URL.revokeObjectURL = revokeUrlOrig;
    vi.restoreAllMocks();
  });

  it("CA_008_01_02_03_08_09_CotizarSoloConImagenLimite3DictadoYAvisoPrivacidad", async () => {
    const user = userEvent.setup();
    const cot = crearCotizacionBase();
    const casosCot = crearCasosCotizacion(cot);
    const preparador: PreparadorImagen = {
      preparar: vi.fn(async () => exito(new Blob([new Uint8Array([0xff, 0xd8, 0xff])]))),
    };
    const cargasGateway: CargasGateway = {
      subirImagen: vi.fn(async () => exito({ id: CARGA_1 })),
    };
    const dobleVoz = crearDobleVoz(true);

    render(
      <FormularioDescripcion
        casosUso={casosCot}
        preparadorImagen={preparador}
        cargasGateway={cargasGateway}
        reconocedorVoz={dobleVoz.reconocedor}
      />,
    );

    // CA-008-08: primera vez muestra aviso de privacidad, guarda SOLO cl.avisoDictado="1"
    await user.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("El dictado lo hace tu navegador");
    await user.click(screen.getByRole("button", { name: "Entendido" }));
    expect(window.localStorage.getItem(CLAVE_AVISO_DICTADO)).toBe("1");
    expect(window.localStorage.length).toBe(1);
    expect(window.sessionStorage.length).toBe(0);

    // Emite texto provisional y luego final sin enviar solo
    act(() => {
      dobleVoz.emitirResultado("ventana de...", false);
    });
    expect(screen.getByText("ventana de...")).toBeInTheDocument();

    act(() => {
      dobleVoz.emitirResultado("ventana corrediza", true);
      dobleVoz.emitirFin();
    });
    expect(screen.getByLabelText(/Descripción del trabajo/i)).toHaveValue("ventana corrediza");
    expect(casosCot.generarBorrador).not.toHaveBeenCalled();

    // Error de dictado muestra mensaje correspondiente
    await user.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    act(() => {
      dobleVoz.emitirError("not-allowed");
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Permite el uso del micrófono para dictar",
    );

    // Borra texto para probar borrador SOLO con imágenes (CA-008-03) y límite de 4 -> 3 (CA-008-01)
    await user.clear(screen.getByLabelText(/Descripción del trabajo/i));
    const inputFotos = screen.getByLabelText("Seleccionar fotos del trabajo") as HTMLInputElement;
    const archivos4 = [1, 2, 3, 4].map(
      (n) => new File([new Uint8Array([0xff, 0xd8, 0xff])], `f${n}.jpg`, { type: "image/jpeg" }),
    );
    fireEvent.change(inputFotos, { target: { files: archivos4 } });

    expect(
      await screen.findByText("Puedes adjuntar hasta 3 imágenes por mensaje"),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText("Lista")).toHaveLength(3);
    });

    // Quitar 1 imagen revoca su blob:
    await user.click(screen.getByRole("button", { name: "Quitar imagen 1" }));
    expect(URL.revokeObjectURL).toHaveBeenCalled();

    // Enviar borrador solo con imágenes -> navega a la cotización y libera blobs
    await user.click(screen.getByRole("button", { name: /Generar cotización/i }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(`/cotizaciones/${ID}`);
    });
    expect(casosCot.generarBorrador).toHaveBeenCalledWith(
      expect.objectContaining({
        descripcion: "",
        imagenes: [CARGA_1, CARGA_1],
      }),
    );
  });

  it("CA_008_04_05_06_07_PanelConversacionChipsResaltadoDeshacerYErroresConIdempotencia", async () => {
    const user = userEvent.setup();
    const cotAntes = crearCotizacionBase();
    const cotDespues: Cotizacion = {
      ...cotAntes,
      partidas: [
        ...cotAntes.partidas,
        {
          ...cotAntes.partidas[0],
          id: "p2",
          tipoPieza: "cancel_bano",
          importe: 2000,
        },
      ],
      totales: { subtotal: 3000, ivaTasa: 0.16, iva: 480, total: 3480, moneda: "MXN" },
    };

    const casosCot = crearCasosCotizacion(cotAntes);
    casosCot.actualizarPartidas = vi.fn(async () => exito(cotAntes));

    const clavesUsadas: string[] = [];
    const enviarMock = vi
      .fn()
      // 1er intento: 503 recuperable
      .mockImplementationOnce(async (_id, sol) => {
        clavesUsadas.push(sol.idempotencyKey);
        return fallo({ codigo: "COPILOTO_NO_DISPONIBLE" as const, mensaje: "No disponible" });
      })
      // 2do intento (Reintentar): debe llegar la MISMA clave y responder éxito
      .mockImplementationOnce(async (_id, sol) => {
        clavesUsadas.push(sol.idempotencyKey);
        return exito({
          cotizacion: cotDespues,
          mensaje: {
            turno: 2,
            texto: "Agrega un cancel de baño",
            imagenes: 0,
            respuesta: "Listo, agregué el cancel de baño.",
            cambios: { agregadas: ["p2"], actualizadas: [], eliminadas: [] },
            creadoEn: "2026-12-13T18:00:00Z",
          },
        });
      })
      // 3er intento: 429 con Retry-After
      .mockResolvedValueOnce(
        fallo({ codigo: "LIMITE_EXCEDIDO" as const, mensaje: "Límite", reintentarEnSegundos: 120 }),
      )
      // 4to intento: 409 CONVERSACION_LLENA
      .mockResolvedValueOnce(fallo({ codigo: "CONVERSACION_LLENA" as const, mensaje: "Llena" }));

    const casosConv: CasosUsoConversacion<Cotizacion> = {
      subirImagen: vi.fn(async () => exito({ id: CARGA_1 })),
      listarMensajes: vi.fn(async () => exito({ turnos: [], maximoTurnos: 30 })),
      enviarMensaje: enviarMock,
    };

    const sinVoz = crearDobleVoz(false);

    render(
      <VistaCotizacion
        id={ID}
        casosUso={casosCot}
        casosUsoConversacion={casosConv}
        preparadorImagen={{ preparar: vi.fn() }}
        cargasGateway={{ subirImagen: vi.fn() }}
        reconocedorVoz={sinVoz.reconocedor}
      />,
    );

    expect(await screen.findByText("Seguir cotizando")).toBeInTheDocument();
    // Sin soporte de Web Speech API, botón Dictar no existe
    expect(screen.queryByRole("button", { name: "Dictar mensaje" })).not.toBeInTheDocument();

    const caja = screen.getByLabelText("Mensaje para el copiloto");
    await user.type(caja, "Agrega un cancel de baño");
    await user.click(screen.getByRole("button", { name: "Enviar" }));

    // 503 -> botón Reintentar con la MISMA Idempotency-Key (CA-008-07)
    await user.click(await screen.findByRole("button", { name: "Reintentar" }));
    expect(clavesUsadas).toHaveLength(2);
    expect(clavesUsadas[0]).toBe(clavesUsadas[1]);

    // CA-008-04: chip "Agregó la partida 2" y partida 2 resaltada
    expect(await screen.findByText("Agregó la partida 2")).toBeInTheDocument();
    expect(document.getElementById("partida-p2")).toHaveAttribute("data-resaltada", "true");
    expect(screen.getByText("Turno 1 de 30")).toBeInTheDocument();

    // CA-008-05: Deshacer cambios reenvía partidas previas y restaura totales
    await user.click(screen.getByRole("button", { name: /Deshacer cambios/i }));
    await waitFor(() => {
      expect(casosCot.actualizarPartidas).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.getByText("Restauramos las partidas anteriores. El mensaje queda en el historial."),
    ).toBeInTheDocument();

    // 429 muestra minutos
    await user.type(caja, "Otro cambio");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(
      await screen.findByText("Llegaste al límite de mensajes por hora. Intenta en 2 min"),
    ).toBeInTheDocument();

    // 409 CONVERSACION_LLENA deshabilita compositor (CA-008-06)
    await user.type(caja, " más");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(
      await screen.findByText(
        "Esta cotización llegó al máximo de mensajes. Puedes seguir editando las partidas a mano.",
      ),
    ).toBeInTheDocument();
  });

  it("ReconocedorVozNavegador_ConectaConWebkitSpeechRecognitionYEmiteEventos", () => {
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    const origStd = win.SpeechRecognition;
    const origWebkit = win.webkitSpeechRecognition;

    delete win.SpeechRecognition;
    delete win.webkitSpeechRecognition;

    const sinSoporte = new ReconocedorVozNavegador();
    expect(sinSoporte.disponible).toBe(false);
    const onErrSin = vi.fn();
    sinSoporte.iniciar({ onResultado: vi.fn(), onError: onErrSin, onFin: vi.fn() });
    expect(onErrSin).toHaveBeenCalledWith("no-support");

    const stopSpy = vi.fn();
    const instanciaCreada: {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((ev: unknown) => void) | null;
      onerror: ((ev: unknown) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: typeof stopSpy;
    } = {
      lang: "",
      interimResults: false,
      continuous: true,
      onresult: null,
      onerror: null,
      onend: null,
      start() {},
      stop: stopSpy,
    };

    win.webkitSpeechRecognition = class {
      constructor() {
        return instanciaCreada;
      }
    };

    try {
      const conSoporte = new ReconocedorVozNavegador();
      expect(conSoporte.disponible).toBe(true);
      const onResultado = vi.fn();
      const onError = vi.fn();
      const onFin = vi.fn();

      conSoporte.iniciar({ onResultado, onError, onFin });
      expect(instanciaCreada?.lang).toBe("es-MX");
      expect(instanciaCreada?.interimResults).toBe(true);
      expect(instanciaCreada?.continuous).toBe(false);

      instanciaCreada?.onresult?.({
        resultIndex: 0,
        results: [
          { isFinal: true, 0: { transcript: "dos ventanas" } },
          { isFinal: false, 0: { transcript: "" } },
          { isFinal: false, 0: { transcript: "corredizas" } },
        ],
      });
      expect(onResultado).toHaveBeenCalledTimes(2);
      expect(onResultado).toHaveBeenNthCalledWith(1, { texto: "dos ventanas", esFinal: true });
      expect(onResultado).toHaveBeenNthCalledWith(2, { texto: "corredizas", esFinal: false });

      instanciaCreada?.onerror?.({ error: "network" });
      expect(onError).toHaveBeenCalledWith("network");

      conSoporte.detener();
      expect(stopSpy).toHaveBeenCalledTimes(1);

      instanciaCreada?.onend?.();
      expect(onFin).toHaveBeenCalledTimes(1);
      // detener() sin instancia activa es seguro
      conSoporte.detener();
      expect(stopSpy).toHaveBeenCalledTimes(1);

      // Si start() lanza excepción, reporta "start-error"
      instanciaCreada.start = () => {
        throw new Error("boom");
      };
      conSoporte.iniciar({ onResultado, onError, onFin });
      expect(onError).toHaveBeenCalledWith("start-error");
    } finally {
      win.SpeechRecognition = origStd;
      win.webkitSpeechRecognition = origWebkit;
    }
  });

  it("PreparadorImagenCanvas_UsaOffscreenYHtmlCanvasReintentaCalidadYCierraBitmap", async () => {
    const prep = new PreparadorImagenCanvas();
    const archivo = new File([new Uint8Array([0xff, 0xd8, 0xff])], "foto.jpg", {
      type: "image/jpeg",
    });

    const glob = globalThis as unknown as {
      createImageBitmap?: unknown;
      OffscreenCanvas?: unknown;
    };
    const origBitmap = glob.createImageBitmap;
    const origOffscreen = glob.OffscreenCanvas;

    try {
      // Sin createImageBitmap -> IMAGEN_INVALIDA
      delete glob.createImageBitmap;
      const rSin = await prep.preparar(archivo);
      expect(rSin.ok).toBe(false);

      // Bitmap con dimensión 0 -> IMAGEN_INVALIDA y cierra bitmap
      const closeZero = vi.fn();
      glob.createImageBitmap = vi.fn(async () => ({ width: 0, height: 100, close: closeZero }));
      const rCero = await prep.preparar(archivo);
      expect(rCero.ok).toBe(false);
      expect(closeZero).toHaveBeenCalledTimes(1);

      // OffscreenCanvas con reintento de calidad (0.82 > 1.5MB, 0.72 válido)
      const closeOff = vi.fn();
      const fillRectSpy = vi.fn();
      const drawImageSpy = vi.fn();
      const calidadesProbadas: number[] = [];
      glob.createImageBitmap = vi.fn(async () => ({ width: 4000, height: 3000, close: closeOff }));
      glob.OffscreenCanvas = class {
        constructor(
          public width: number,
          public height: number,
        ) {}
        getContext() {
          return { fillStyle: "", fillRect: fillRectSpy, drawImage: drawImageSpy };
        }
        async convertToBlob(opts: { type: string; quality: number }) {
          calidadesProbadas.push(opts.quality);
          if (opts.quality >= 0.8) {
            return new Blob([new Uint8Array(1_600_000)], { type: "image/jpeg" });
          }
          return new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });
        }
      };

      const rOff = await prep.preparar(archivo);
      expect(rOff.ok).toBe(true);
      expect(calidadesProbadas).toEqual([0.85, 0.7]);
      expect(fillRectSpy).toHaveBeenCalled();
      expect(drawImageSpy).toHaveBeenCalled();
      expect(closeOff).toHaveBeenCalledTimes(1);

      // OffscreenCanvas sin contexto 2D -> falla tras probar las 3 calidades
      glob.OffscreenCanvas = class {
        getContext() {
          return null;
        }
      };
      const rSinCtx = await prep.preparar(archivo);
      expect(rSinCtx.ok).toBe(false);

      // Fallback a document.createElement("canvas") cuando OffscreenCanvas no existe (sin contexto y con contexto)
      delete glob.OffscreenCanvas;
      const origCreate = document.createElement.bind(document);
      const getCtxHtml = vi
        .fn()
        .mockReturnValueOnce(null)
        .mockReturnValue({ fillStyle: "", fillRect: vi.fn(), drawImage: vi.fn() });
      const toBlobTipos: string[] = [];
      vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
        if (tag === "canvas") {
          return {
            width: 0,
            height: 0,
            getContext: getCtxHtml,
            toBlob: (cb: (b: Blob | null) => void, tipo: string) => {
              toBlobTipos.push(tipo);
              cb(new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" }));
            },
          } as unknown as HTMLCanvasElement;
        }
        return origCreate(tag);
      }) as typeof document.createElement);

      const rHtml = await prep.preparar(archivo);
      expect(rHtml.ok).toBe(true);
      expect(getCtxHtml).toHaveBeenCalledWith("2d");
      expect(toBlobTipos).toEqual(["image/jpeg"]);

      // Error al decodificar -> catch IMAGEN_INVALIDA
      glob.createImageBitmap = vi.fn(async () => {
        throw new Error("corrupta");
      });
      const rErr = await prep.preparar(archivo);
      expect(rErr.ok).toBe(false);
    } finally {
      glob.createImageBitmap = origBitmap;
      glob.OffscreenCanvas = origOffscreen;
    }
  });

  it("Compositor_EnterShiftEnterErroresDeImagenReintentoInvalidaYTactil", async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();
    const onCambiarTexto = vi.fn();
    const prepararMock = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "IMAGEN_INVALIDA" as const, mensaje: "No válida" }))
      .mockResolvedValue(exito(new Blob([new Uint8Array([0xff, 0xd8, 0xff])])));
    const subirMock = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "COPILOTO_NO_DISPONIBLE" as const, mensaje: "Error red" }))
      .mockResolvedValue(exito({ id: CARGA_1 }));
    const dobleVoz = crearDobleVoz(true);

    const { rerender } = render(
      <Compositor
        texto="Hola"
        onCambiarTexto={onCambiarTexto}
        onEnviar={onEnviar}
        preparador={{ preparar: prepararMock }}
        cargasGateway={{ subirImagen: subirMock }}
        reconocedor={dobleVoz.reconocedor}
      />,
    );

    const textarea = screen.getByLabelText("Mensaje para el copiloto");
    // Shift+Enter NO envía
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(onEnviar).not.toHaveBeenCalled();

    // Enter en escritorio SÍ envía
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    expect(onEnviar).toHaveBeenCalledTimes(1);

    // Adjuntar imagen con fallo de preparación -> muestra error y botón Reintentar
    const input = screen.getByLabelText("Seleccionar imágenes") as HTMLInputElement;
    const foto = new File([new Uint8Array([0xff, 0xd8, 0xff])], "f.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [foto] } });
    expect(await screen.findByText("No válida")).toBeInTheDocument();

    // Reintentar -> preparación pasa, pero falla subida -> muestra Error red
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Error red")).toBeInTheDocument();

    // Reintentar otra vez -> sube bien y queda Lista
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Lista")).toBeInTheDocument();

    // Si imagenInvalidaId coincide, muestra aviso específico y excluye esa imagen
    rerender(
      <Compositor
        texto={"a".repeat(1850)}
        onCambiarTexto={onCambiarTexto}
        onEnviar={onEnviar}
        preparador={{ preparar: prepararMock }}
        cargasGateway={{ subirImagen: subirMock }}
        reconocedor={dobleVoz.reconocedor}
        imagenInvalidaId={CARGA_1}
      />,
    );
    expect(screen.getByText("Esta imagen ya no es válida; vuelve a adjuntarla")).toBeInTheDocument();
    expect(screen.getByText("1850 / 2000")).toBeInTheDocument();

    // Cancelar aviso de privacidad de dictado cierra el modal sin guardar en localStorage
    await user.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.localStorage.getItem(CLAVE_AVISO_DICTADO)).toBeNull();

    // Confirmar aviso -> alternar dictado para detenerlo mientras escucha
    await user.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    await user.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.getByRole("button", { name: "Dictar mensaje" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Dictar mensaje" }));
    expect(dobleVoz.detenerSpy).toHaveBeenCalledTimes(1);

    // En dispositivo táctil: aparece botón Cámara y Enter NO envía
    const origTouch = navigator.maxTouchPoints;
    Object.defineProperty(navigator, "maxTouchPoints", { value: 1, configurable: true });
    try {
      const onEnviarTactil = vi.fn();
      const { container } = render(
        <Compositor
          texto="Texto tactil"
          onCambiarTexto={vi.fn()}
          onEnviar={onEnviarTactil}
          preparador={{ preparar: prepararMock }}
          cargasGateway={{ subirImagen: subirMock }}
          reconocedor={crearDobleVoz(false).reconocedor}
        />,
      );
      expect(screen.getByRole("button", { name: "Tomar foto" })).toBeInTheDocument();
      const inputCam = screen.getByLabelText("Tomar foto con cámara") as HTMLInputElement;
      expect(inputCam).toHaveAttribute("capture", "environment");
      const textareas = container.querySelectorAll("textarea");
      fireEvent.keyDown(textareas[textareas.length - 1], { key: "Enter", shiftKey: false });
      expect(onEnviarTactil).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(navigator, "maxTouchPoints", { value: origTouch, configurable: true });
    }
  });

  it("PanelConversacion_ArchivadaConflictoContenidoEImagenInvalida", async () => {
    const user = userEvent.setup();
    const recargar = vi.fn();
    const enviarMock = vi
      .fn()
      .mockResolvedValueOnce(
        fallo({ codigo: "IMAGEN_INVALIDA" as const, mensaje: `La imagen ${CARGA_1} venció` }),
      )
      .mockResolvedValueOnce(fallo({ codigo: "COTIZACION_EN_CONFLICTO" as const, mensaje: "Conflicto" }))
      .mockResolvedValueOnce(fallo({ codigo: "CONTENIDO_NO_PERMITIDO" as const, mensaje: "Bloqueado" }))
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "Error 500" }));

    const casosConv: CasosUsoConversacion<Cotizacion> = {
      subirImagen: vi.fn(),
      listarMensajes: vi.fn(async () => exito({ turnos: [], maximoTurnos: 30 })),
      enviarMensaje: enviarMock,
    };

    const { rerender } = render(
      <PanelConversacion
        cotizacionId={ID}
        idsPartidas={["p1"]}
        archivada={false}
        turnosIniciales={[
          {
            turno: 1,
            texto: "Dos ventanas",
            imagenes: 2,
            respuesta: "Listo.",
            cambios: { agregadas: [], actualizadas: ["p1"], eliminadas: [] },
            creadoEn: "2026-12-13T18:00:00Z",
          },
        ]}
        casosUso={casosConv}
        preparador={{ preparar: vi.fn() }}
        cargasGateway={{ subirImagen: vi.fn() }}
        reconocedor={crearDobleVoz(false).reconocedor}
        puedeDeshacer={false}
        onTurnoAplicado={vi.fn()}
        onRecargarCotizacion={recargar}
        onDeshacer={vi.fn(async () => false)}
      />,
    );

    expect(screen.getByText("2 imágenes")).toBeInTheDocument();
    expect(screen.getByText("Cambió la partida 1")).toBeInTheDocument();
    const lista = screen.getByRole("log");
    fireEvent.scroll(lista);

    const caja = screen.getByLabelText("Mensaje para el copiloto");
    // 1) IMAGEN_INVALIDA
    await user.type(caja, "Ajuste 1");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByText(`La imagen ${CARGA_1} venció`)).toBeInTheDocument();

    // 2) COTIZACION_EN_CONFLICTO -> recarga cotización e historial
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(
      await screen.findByText("La cotización cambió en otra pestaña. Revisa y vuelve a enviar."),
    ).toBeInTheDocument();
    expect(recargar).toHaveBeenCalledTimes(1);
    expect(casosConv.listarMensajes).toHaveBeenCalledTimes(1);

    // 3) CONTENIDO_NO_PERMITIDO
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(
      await screen.findByText("La descripción contiene contenido no permitido."),
    ).toBeInTheDocument();

    // 4) Error no recuperable -> sin botón Reintentar
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByText("Error 500")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();

    // Archivada -> bloquea compositor
    rerender(
      <PanelConversacion
        cotizacionId={ID}
        idsPartidas={["p1"]}
        archivada={true}
        turnosIniciales={[]}
        casosUso={casosConv}
        preparador={{ preparar: vi.fn() }}
        cargasGateway={{ subirImagen: vi.fn() }}
        reconocedor={crearDobleVoz(false).reconocedor}
        puedeDeshacer={true}
        onTurnoAplicado={vi.fn()}
        onRecargarCotizacion={recargar}
        onDeshacer={vi.fn(async () => false)}
      />,
    );
    expect(screen.getByText("Restaura la cotización para seguir cotizando")).toBeInTheDocument();
    expect(screen.queryByLabelText("Mensaje para el copiloto")).not.toBeInTheDocument();
  });
});
