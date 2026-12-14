import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VistaCotizacion } from "@/modules/cotizaciones/ui/VistaCotizacion";
import type { CasosUsoCotizaciones } from "@/modules/cotizaciones/application/casosUso";
import type { Cotizacion } from "@/modules/cotizaciones/domain/modelos";
import type { CasosUsoPerfil, PerfilTaller } from "@/modules/perfil";
import { exito, fallo } from "@/shared/core/result";
import { crearCasosUsoCompartir as crearCasosUsoCompartirReal, type CasosUsoCompartir } from "../application/casosUso";
import type { CompartirGateway } from "../application/puertos";
import type { CompartidoCotizacion } from "../domain/modelos";
import { PLANTILLA_DEFECTO } from "../domain/reglas";
import { BotonCompartir } from "./BotonCompartir";
import { CampoCliente } from "./CampoCliente";
import { DialogoCompartir } from "./DialogoCompartir";
import { PanelPendientes } from "./PanelPendientes";

const ID = "01JFA1234567890ABCDEFGHJKM";
const TOKEN_1 = "A".repeat(43);
const TOKEN_2 = "Z".repeat(43);

const PERFIL_OK: PerfilTaller = {
  nombreTaller: "Aluminios El Corte",
  telefono: "5512345678",
  vigenciaDias: 15,
  plantillaMensaje: PLANTILLA_DEFECTO,
  actualizadoEn: "2026-12-13T18:00:00Z",
};

const COMPARTIDO_1: CompartidoCotizacion = {
  token: TOKEN_1,
  ruta: `/c/${TOKEN_1}`,
  creadoEn: "2026-12-13T18:00:00Z",
  instantaneaEn: "2026-12-13T18:00:00Z",
  expiraEn: "2026-12-28T23:59:59Z",
  vistas: 4,
  desactualizado: false,
  plantillaMensaje: PLANTILLA_DEFECTO,
  folio: "CL-01JFA123",
  total: 1740,
  moneda: "MXN",
};

function crearCotizacion(overrides?: Partial<Cotizacion>): Cotizacion {
  return {
    id: ID,
    estado: "borrador",
    cliente: "Sra. López",
    descripcion: "2 ventanas corredizas 1.50 x 1.20",
    partidas: [
      {
        id: "p1",
        tipoPieza: "ventana_corrediza",
        anchoMm: 1500,
        altoMm: 1200,
        cantidad: 2,
        lineaAluminio: "linea_2",
        acabado: "natural",
        vidrio: "claro_6mm",
        notas: null,
        estado: "completa",
        preguntas: [],
        materialesFaltantes: [],
        areaVidrioM2: 3.6,
        metrosLinealesPerfil: 10.8,
        importe: 1500,
      },
    ],
    totales: { subtotal: 1500, ivaTasa: 0.16, iva: 240, total: 1740, moneda: "MXN" },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
    ...overrides,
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

function crearCasosPerfil(perfil: PerfilTaller | null): CasosUsoPerfil {
  return {
    obtenerPerfil: vi.fn(async () => exito(perfil)),
    guardarPerfil: vi.fn(async () => exito(PERFIL_OK)),
  };
}

function crearCasosCompartir(overrides?: Partial<CasosUsoCompartir>): CasosUsoCompartir {
  return {
    cambiarCliente: vi.fn(async (_id, cliente) => exito({ id: ID, cliente })),
    obtenerCompartido: vi.fn(async () => exito(null)),
    prepararCompartido: vi.fn(async () => exito({ compartido: COMPARTIDO_1, actualizado: false })),
    actualizarEnlace: vi.fn(async () => exito({ ...COMPARTIDO_1, desactualizado: false })),
    nuevoEnlace: vi.fn(async () =>
      exito({ ...COMPARTIDO_1, token: TOKEN_2, ruta: `/c/${TOKEN_2}` }),
    ),
    revocar: vi.fn(async () => exito(undefined)),
    ...overrides,
  };
}

describe("Flujo de compartir en VistaCotizacion (CA-007-03..08)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("CA_007_03_PendientesLocalesY409DelBackBloqueanConAriaDisabledFocusable", async () => {
    const user = userEvent.setup();
    const cotIncompleta = crearCotizacion({
      cliente: null,
      partidas: [
        {
          id: "p1",
          tipoPieza: "ventana_corrediza",
          anchoMm: null,
          altoMm: 1200,
          cantidad: 1,
          lineaAluminio: null,
          acabado: null,
          vidrio: null,
          notas: null,
          estado: "incompleta",
          preguntas: ["¿Ancho?"],
          materialesFaltantes: [],
          areaVidrioM2: null,
          metrosLinealesPerfil: null,
          importe: null,
        },
      ],
    });

    const casosCompartir = crearCasosCompartir();
    render(
      <VistaCotizacion
        id={ID}
        casosUso={crearCasosCotizacion(cotIncompleta)}
        casosUsoCompartir={casosCompartir}
        casosUsoPerfil={crearCasosPerfil(null)}
      />,
    );

    const btnCompartir = await screen.findByRole("button", { name: "Compartir" });
    expect(btnCompartir).toHaveAttribute("aria-disabled", "true");
    expect(btnCompartir).not.toBeDisabled();

    await user.click(btnCompartir);
    expect(screen.getByText("Para compartir falta:")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Completar datos del taller/i })).toHaveAttribute(
      "href",
      `/perfil?volver=${encodeURIComponent(`/cotizaciones/${ID}`)}`,
    );

    // Clic en "Agregar nombre del cliente" abre y enfoca el campo cliente
    const botonesCliente = screen.getAllByRole("button", { name: /Agregar nombre del cliente/i });
    await user.click(botonesCliente[0]);
    const inputCliente = screen.getByLabelText(/Cliente:/i);
    await user.type(inputCliente, "Ing. Ramírez");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => {
      expect(casosCompartir.cambiarCliente).toHaveBeenCalledWith(ID, "Ing. Ramírez");
    });
  });

  it("CA_007_03_MuestraPendientesDe409DelBackAunqueInterfazNoLosDetectara", async () => {
    const user = userEvent.setup();
    const casosCompartir = crearCasosCompartir({
      prepararCompartido: vi.fn(async () =>
        fallo({
          codigo: "COTIZACION_INCOMPLETA",
          mensaje: "Falta precio",
          pendientes: [{ tipo: "partida_sin_precio", partidaId: "p1" }],
        }),
      ),
    });

    render(
      <VistaCotizacion
        id={ID}
        casosUso={crearCasosCotizacion(crearCotizacion())}
        casosUsoCompartir={casosCompartir}
        casosUsoPerfil={crearCasosPerfil(PERFIL_OK)}
      />,
    );

    await user.click(await screen.findByRole("button", { name: "Compartir" }));
    expect(await screen.findByText("Para compartir falta:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Revisar precio de la partida 1/i })).toBeInTheDocument();
  });

  it("CA_007_04_05_06_07_DialogoWhatsappSincronoSinFiltrarTelefonoNiMensaje_NuevoEnlaceYRevocar", async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const llamadasBff: unknown[] = [];

    const casosCompartir = crearCasosCompartir({
      prepararCompartido: vi.fn(async (cotId) => {
        llamadasBff.push({ op: "preparar", cotId });
        return exito({ compartido: COMPARTIDO_1, actualizado: true });
      }),
      nuevoEnlace: vi.fn(async (cotId) => {
        llamadasBff.push({ op: "nuevoEnlace", cotId });
        return exito({ ...COMPARTIDO_1, token: TOKEN_2, ruta: `/c/${TOKEN_2}` });
      }),
      revocar: vi.fn(async (cotId) => {
        llamadasBff.push({ op: "revocar", cotId });
        return exito(undefined);
      }),
    });

    render(
      <VistaCotizacion
        id={ID}
        casosUso={crearCasosCotizacion(crearCotizacion())}
        casosUsoCompartir={casosCompartir}
        casosUsoPerfil={crearCasosPerfil(PERFIL_OK)}
      />,
    );

    await user.click(await screen.findByRole("button", { name: "Compartir" }));

    const dialogo = await screen.findByRole("dialog");
    expect(dialogo).toBeInTheDocument();
    expect(screen.getByText("Actualizamos el enlace con tus últimos cambios")).toBeInTheDocument();

    const textarea = screen.getByLabelText(/Mensaje para tu cliente/i) as HTMLTextAreaElement;
    expect(textarea.value).toContain("Sra. López");
    expect(textarea.value).toContain("CL-01JFA123");
    expect(textarea.value).toContain("Aluminios El Corte");
    expect(textarea.value).toContain("$1,740.00");
    expect(textarea.value).toContain(`/c/${TOKEN_1}`);

    // CA-007-05: borra el enlace y escribe teléfono con espacios -> se agrega el enlace y llama window.open síncrono
    await user.clear(textarea);
    await user.type(textarea, "Hola te mando tu presupuesto");
    await user.type(screen.getByLabelText(/WhatsApp del cliente/i), "55 1234 5678");
    await user.click(screen.getByRole("button", { name: /Enviar por WhatsApp/i }));

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [urlAbierta, target, features] = openSpy.mock.calls[0];
    expect(String(urlAbierta)).toMatch(/^https:\/\/wa\.me\/525512345678\?text=/);
    expect(decodeURIComponent(String(urlAbierta))).toContain(`/c/${TOKEN_1}`);
    expect(target).toBe("_blank");
    expect(features).toBe("noopener,noreferrer");
    expect(screen.getByText("Agregamos el enlace al final del mensaje")).toBeInTheDocument();

    // Copiar enlace y mensaje dentro del diálogo
    await user.click(within(dialogo).getByRole("button", { name: /Copiar enlace/i }));
    expect(writeText).toHaveBeenCalled();
    await user.click(within(dialogo).getByRole("button", { name: /Copiar mensaje/i }));
    expect(writeText).toHaveBeenCalledTimes(2);

    // CA-007-07: Generar enlace nuevo cambia el token en el mensaje
    await user.click(within(dialogo).getByRole("button", { name: /Generar enlace nuevo/i }));
    expect(screen.getByText("El enlace anterior dejará de funcionar")).toBeInTheDocument();
    await user.click(within(dialogo).getByRole("button", { name: /Confirmar enlace nuevo/i }));
    await waitFor(() => {
      expect(textarea.value).toContain(`/c/${TOKEN_2}`);
    });

    // CA-007-07: Dejar de compartir cierra diálogo y apaga insignia
    await user.click(within(dialogo).getByRole("button", { name: /Dejar de compartir/i }));
    await user.click(within(dialogo).getByRole("button", { name: /Confirmar dejar de compartir/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("El enlace dejó de funcionar")).toBeInTheDocument();

    // CA-007-06: ninguna llamada al BFF incluyó teléfono ni mensaje
    const serializado = JSON.stringify(llamadasBff);
    expect(serializado).not.toContain("5512345678");
    expect(serializado).not.toContain("Hola te mando tu presupuesto");
  });

  it("CA_007_08_AvisoDesactualizadoYActualizarEnlace", async () => {
    const user = userEvent.setup();
    const casosCompartir = crearCasosCompartir({
      obtenerCompartido: vi.fn(async () => exito({ ...COMPARTIDO_1, desactualizado: true })),
    });

    render(
      <VistaCotizacion
        id={ID}
        casosUso={crearCasosCotizacion(crearCotizacion())}
        casosUsoCompartir={casosCompartir}
        casosUsoPerfil={crearCasosPerfil(PERFIL_OK)}
      />,
    );

    expect(
      await screen.findByText(
        "Editaste la cotización después de compartirla. El cliente ve la versión anterior.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Compartida · vence/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Actualizar enlace/i }));
    await waitFor(() => {
      expect(
        screen.queryByText(
          "Editaste la cotización después de compartirla. El cliente ve la versión anterior.",
        ),
      ).not.toBeInTheDocument();
    });
  });

  it("DialogoCompartir_TecladoEscapeTabShareNativoErroresCopiarYConfirmaciones", async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();
    const onNuevoEnlace = vi.fn(async () => ({
      ...COMPARTIDO_1,
      token: TOKEN_2,
      ruta: `/c/${TOKEN_2}`,
      folio: undefined,
      total: undefined,
    }));
    const onRevocar = vi.fn(async () => false);
    const shareSpy = vi.fn<(datos: { title?: string; text?: string; url?: string }) => Promise<void>>(
      async () => undefined,
    );
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const origShare = (navigator as unknown as { share?: unknown }).share;
    Object.defineProperty(navigator, "share", { value: shareSpy, configurable: true });
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockRejectedValueOnce(new Error("sin permiso"))
      .mockResolvedValue(undefined);

    try {
      const { unmount } = render(
        <DialogoCompartir
          compartido={COMPARTIDO_1}
          origenApp="https://app.ejemplo.com///"
          cliente="Sra. López"
          folio="CL-FALLBACK"
          taller="Vidriería Norte"
          total={1740}
          actualizado={false}
          onNuevoEnlace={onNuevoEnlace}
          onRevocar={onRevocar}
          onCerrar={onCerrar}
        />,
      );

      const dialogo = screen.getByRole("dialog");
      const textarea = screen.getByLabelText(/Mensaje para tu cliente/i) as HTMLTextAreaElement;
      expect(document.activeElement).toBe(textarea);
      expect(textarea.value).toContain(`https://app.ejemplo.com/c/${TOKEN_1}`);
      expect(textarea.value).not.toContain("//c/");
      expect(dialogo).toHaveTextContent("Enlace activo · vence el");
      expect(dialogo).toHaveTextContent("4 vistas");

      // Teléfono inválido muestra alerta y no abre window.open
      const inputTel = screen.getByLabelText(/WhatsApp del cliente/i);
      await user.type(inputTel, "123");
      await user.click(screen.getByRole("button", { name: /Enviar por WhatsApp/i }));
      expect(screen.getByRole("alert")).toHaveTextContent("10 dígitos");
      expect(openSpy).not.toHaveBeenCalled();

      // Limpia teléfono (solo espacios) -> abre wa.me/?text= sin error
      await user.clear(inputTel);
      await user.type(inputTel, "   ");
      await user.click(screen.getByRole("button", { name: /Enviar por WhatsApp/i }));
      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(String(openSpy.mock.calls[0][0])).toMatch(/^https:\/\/wa\.me\/\?text=/);

      // Copiar enlace cuando falla clipboard mantiene el botón sin marcar "Copiado"; cuando pasa cambia a "Copiado"
      await user.click(within(dialogo).getByRole("button", { name: /Copiar enlace/i }));
      expect(within(dialogo).queryByRole("button", { name: "Copiado" })).not.toBeInTheDocument();

      await user.click(within(dialogo).getByRole("button", { name: /Copiar enlace/i }));
      expect(await within(dialogo).findByRole("button", { name: "Copiado" })).toBeInTheDocument();
      expect(writeText).toHaveBeenLastCalledWith(`https://app.ejemplo.com/c/${TOKEN_1}`);

      await user.click(within(dialogo).getByRole("button", { name: /Copiar mensaje/i }));
      expect(within(dialogo).getByRole("button", { name: "Copiado" })).toBeInTheDocument();

      // Compartir nativo con navigator.share
      await user.click(within(dialogo).getByRole("button", { name: /Más opciones/i }));
      expect(shareSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Cotización CL-FALLBACK",
          url: `https://app.ejemplo.com/c/${TOKEN_1}`,
        }),
      );
      expect(shareSpy.mock.calls[0]?.[0]?.text).not.toContain(`https://app.ejemplo.com/c/${TOKEN_1}`);

      // Confirmación nuevo enlace -> Cancelar vuelve a vista normal; Confirmar usa fallback folio/total
      await user.click(within(dialogo).getByRole("button", { name: /Generar enlace nuevo/i }));
      await user.click(within(dialogo).getByRole("button", { name: "Cancelar" }));
      expect(screen.queryByText("El enlace anterior dejará de funcionar")).not.toBeInTheDocument();

      await user.click(within(dialogo).getByRole("button", { name: /Generar enlace nuevo/i }));
      await user.click(within(dialogo).getByRole("button", { name: /Confirmar enlace nuevo/i }));
      expect(
        await screen.findByText("Generamos un enlace nuevo y actualizamos el mensaje."),
      ).toBeInTheDocument();
      expect(textarea.value).toContain("CL-FALLBACK");
      expect(textarea.value).toContain("$1,740.00");

      // Confirmación revocar -> Cancelar cierra confirmación; Confirmar con false NO llama onCerrar
      await user.click(within(dialogo).getByRole("button", { name: /Dejar de compartir/i }));
      await user.click(within(dialogo).getByRole("button", { name: "Cancelar" }));
      await user.click(within(dialogo).getByRole("button", { name: /Dejar de compartir/i }));
      await user.click(within(dialogo).getByRole("button", { name: /Confirmar dejar de compartir/i }));
      expect(onRevocar).toHaveBeenCalledTimes(1);
      expect(onCerrar).not.toHaveBeenCalled();

      // Focus trap Tab / Shift+Tab y Escape
      const enfocables = Array.from(
        dialogo.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      primero.focus();
      fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
      expect(document.activeElement).toBe(ultimo);

      fireEvent.keyDown(document, { key: "Tab", shiftKey: false });
      expect(document.activeElement).toBe(primero);

      fireEvent.keyDown(document, { key: "Escape" });
      expect(onCerrar).toHaveBeenCalledTimes(1);

      unmount();
    } finally {
      Object.defineProperty(navigator, "share", { value: origShare, configurable: true });
    }
  });

  it("CampoCliente_PanelPendientes_BotonCompartir_y_CasosUsoCompartir", async () => {
    const user = userEvent.setup();

    // CampoCliente: soloLectura con y sin cliente
    const { container: contCliente, rerender: rerenderCliente } = render(
      <CampoCliente cliente="Arq. Pérez" soloLectura={true} onGuardar={vi.fn(async () => null)} />,
    );
    expect(screen.getByText("Arq. Pérez")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar/i })).not.toBeInTheDocument();

    rerenderCliente(
      <CampoCliente cliente={null} soloLectura={true} onGuardar={vi.fn(async () => null)} />,
    );
    expect(contCliente.firstChild).toBeNull();

    // CampoCliente editable: abrir, validar vacío / >120, error de guardado, cancelar, guardar 120 exactos
    const guardarCliente = vi
      .fn<((c: string) => Promise<string | null>)>()
      .mockResolvedValueOnce("Fallo en servidor")
      .mockResolvedValueOnce(null);
    rerenderCliente(
      <CampoCliente cliente="Inicial" soloLectura={false} onGuardar={guardarCliente} />,
    );
    await user.click(screen.getByRole("button", { name: /Editar/i }));
    const input = screen.getByLabelText(/Cliente:/i);
    expect(input).toHaveValue("Inicial");
    await user.clear(input);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Escribe el nombre del cliente (1 a 120 caracteres).",
    );

    await user.type(input, "A".repeat(120));
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("Fallo en servidor")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => {
      expect(screen.queryByLabelText(/Cliente:/i)).not.toBeInTheDocument();
    });

    // Abrir y cancelar
    await user.click(screen.getByRole("button", { name: /Editar/i }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText(/Cliente:/i)).not.toBeInTheDocument();

    // PanelPendientes: vacío -> null; todos los tipos -> mensajes exactos y click en partida
    const onEnfocarPartida = vi.fn();
    const { container: contPend, rerender: rerenderPend } = render(
      <PanelPendientes
        pendientes={[]}
        cotizacionId={ID}
        ordenPartidas={["p1", "p2"]}
        onEnfocarCliente={vi.fn()}
        onEnfocarPartida={onEnfocarPartida}
        onCerrar={vi.fn()}
      />,
    );
    expect(contPend.firstChild).toBeNull();

    rerenderPend(
      <PanelPendientes
        pendientes={[
          { tipo: "sin_partidas" },
          { tipo: "partida_incompleta", partidaId: "p2" },
          { tipo: "partida_sin_precio", partidaId: "desconocida" },
        ]}
        cotizacionId={ID}
        ordenPartidas={["p1", "p2"]}
        onEnfocarCliente={vi.fn()}
        onEnfocarPartida={onEnfocarPartida}
        onCerrar={vi.fn()}
      />,
    );
    expect(screen.getByText("La cotización no tiene partidas para compartir.")).toBeInTheDocument();
    expect(screen.getByText("La partida 2 tiene datos pendientes.")).toBeInTheDocument();
    expect(screen.getByText("La partida 1 tiene materiales sin precio.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Completar partida 2" }));
    expect(onEnfocarPartida).toHaveBeenCalledWith("p2");

    // BotonCompartir: archivada, cargando, tienePendientes, normal
    const { rerender: rerenderBtn } = render(
      <BotonCompartir tienePendientes={true} archivada={true} onClick={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Compartir" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Compartir" })).not.toHaveAttribute("aria-disabled");

    rerenderBtn(<BotonCompartir tienePendientes={false} cargando={true} onClick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Preparando..." })).toBeDisabled();

    rerenderBtn(<BotonCompartir tienePendientes={false} onClick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Compartir" }).className).toContain("bg-marca-azul");

    // crearCasosUsoCompartir directo (validación 120 chars, obtenerCompartido, errores, opciones defecto)
    const gw: CompartirGateway = {
      cambiarCliente: vi.fn(async (_id, c) => exito({ id: ID, cliente: c })),
      obtenerCompartido: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "Fallo get" }),
      ),
      compartir: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "Fallo put" }),
      ),
      revocar: vi.fn(async () => exito(undefined)),
    };
    const casos = crearCasosUsoCompartirReal(gw);
    expect(await casos.cambiarCliente(ID, "   ")).toEqual({
      ok: false,
      error: {
        codigo: "PARAMETROS_INVALIDOS",
        mensaje: "El nombre del cliente debe tener entre 1 y 120 caracteres.",
      },
    });
    expect((await casos.cambiarCliente(ID, "A".repeat(120))).ok).toBe(true);
    expect((await casos.obtenerCompartido(ID)).ok).toBe(false);
    expect((await casos.prepararCompartido(ID)).ok).toBe(false);
    expect((await casos.actualizarEnlace(ID)).ok).toBe(false);
    expect(gw.compartir).toHaveBeenCalledWith(ID, {});
  });

  it("VistaCotizacion_AbrirCompartirInicial_ErroresDeAccionesYDesactualizadoAlGuardar", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    const cot = crearCotizacion();
    const casosCot = crearCasosCotizacion(cot);
    const casosComp = crearCasosCompartir({
      obtenerCompartido: vi.fn(async () => exito(COMPARTIDO_1)),
      cambiarCliente: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "No se pudo guardar cliente" }),
      ),
      actualizarEnlace: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "No se pudo actualizar enlace" }),
      ),
      nuevoEnlace: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "No se pudo generar nuevo" }),
      ),
      revocar: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "No se pudo revocar" }),
      ),
    });

    render(
      <VistaCotizacion
        id={ID}
        abrirCompartirInicial={true}
        casosUso={casosCot}
        casosUsoCompartir={casosComp}
        casosUsoPerfil={crearCasosPerfil(PERFIL_OK)}
      />,
    );

    // abrirCompartirInicial abre el diálogo automáticamente al terminar de cargar
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    // Cerrar diálogo enfoca de vuelta el botón Compartir
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Compartir" }));

    // Guardar partidas cuando ya existe compartido marca desactualizado=true y muestra aviso
    const botonesEditar = screen.getAllByRole("button", { name: /Editar/i });
    await user.click(botonesEditar[botonesEditar.length - 1]);
    await user.click(screen.getByRole("button", { name: /Guardar y recalcular/i }));
    expect(
      await screen.findByText(
        "Editaste la cotización después de compartirla. El cliente ve la versión anterior.",
      ),
    ).toBeInTheDocument();

    // Error al actualizar enlace muestra alerta
    await user.click(screen.getByRole("button", { name: /Actualizar enlace/i }));
    expect(await screen.findByText("No se pudo actualizar enlace")).toBeInTheDocument();
  });
});
