import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VistaCotizacion } from "@/modules/cotizaciones/ui/VistaCotizacion";
import type { CasosUsoCotizaciones } from "@/modules/cotizaciones/application/casosUso";
import type { Cotizacion } from "@/modules/cotizaciones/domain/modelos";
import type { CasosUsoPerfil, PerfilTaller } from "@/modules/perfil";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCompartir } from "../application/casosUso";
import type { CompartidoCotizacion } from "../domain/modelos";
import { PLANTILLA_DEFECTO } from "../domain/reglas";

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
});
