// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { Cotizacion, PartidaEntrada } from "../domain/modelos";
import { crearCasosUsoCotizaciones } from "./casosUso";
import type { CotizacionesGateway } from "./puertos";

function cotizacionEjemplo(): Cotizacion {
  return {
    id: "01JFA1234567890ABCDEFGHJKM",
    estado: "borrador",
    cliente: "Sra. López",
    descripcion: "2 ventanas corredizas",
    partidas: [],
    totales: {
      subtotal: 1000,
      ivaTasa: 0.16,
      iva: 160,
      total: 1160,
      moneda: "MXN",
    },
    creadaEn: "2026-12-12T10:00:00Z",
    actualizadaEn: null,
  };
}

function crearGatewayFalso(): CotizacionesGateway {
  const ejemplo = cotizacionEjemplo();
  return {
    generarBorrador: vi.fn(async () => exito(ejemplo)),
    obtenerCotizacion: vi.fn(async () => exito(ejemplo)),
    actualizarPartidas: vi.fn(async () => exito(ejemplo)),
    obtenerCatalogo: vi.fn(async () => exito([])),
    listarCotizaciones: vi.fn(async () => exito({ cotizaciones: [] })),
    cambiarArchivo: vi.fn(async () => exito({ ...ejemplo, archivada: true })),
    buscarCotizaciones: vi.fn(async () =>
      exito({ cotizaciones: [], revisionCompleta: true }),
    ),
    obtenerResumen: vi.fn(async () =>
      exito({
        activas: 5,
        archivadas: 1,
        porCompletar: 2,
        completo: true,
        mes: { periodo: "2026-12", cotizaciones: 3, totalCotizado: 12000, moneda: "MXN" as const },
      }),
    ),
  };
}

describe("cotizaciones/application", () => {
  it("generarBorrador_ValidaCamposYEnviaAlGateway", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const res = await casos.generarBorrador({
      descripcion: "  2 ventanas de 1.50 x 1.20  ",
      cliente: "  Taller Norte ",
      idempotencyKey: "uuid-1",
    });

    expect(res.ok).toBe(true);
    expect(gateway.generarBorrador).toHaveBeenCalledWith({
      descripcion: "2 ventanas de 1.50 x 1.20",
      cliente: "Taller Norte",
      idempotencyKey: "uuid-1",
    });
  });

  it("generarBorrador_DescripcionOClienteInvalido_NoInvocaGateway", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const sinDesc = await casos.generarBorrador({
      descripcion: "   ",
      idempotencyKey: "uuid-1",
    });
    expect(sinDesc.ok).toBe(false);

    const clienteLargo = await casos.generarBorrador({
      descripcion: "ventana",
      cliente: "c".repeat(121),
      idempotencyKey: "uuid-1",
    });
    expect(clienteLargo.ok).toBe(false);
    expect(gateway.generarBorrador).not.toHaveBeenCalled();
  });

  it("obtenerCotizacion_ConIdValidoOVacio", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const vacio = await casos.obtenerCotizacion("  ");
    expect(vacio).toEqual(
      fallo({
        codigo: "COTIZACION_NO_ENCONTRADA",
        mensaje: "No existe una cotización con ese identificador.",
      }),
    );

    const ok = await casos.obtenerCotizacion(" 01ABC ");
    expect(ok.ok).toBe(true);
    expect(gateway.obtenerCotizacion).toHaveBeenCalledWith("01ABC");
  });

  it("actualizarPartidas_ValidaIdPartidasYCantidad", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const idVacio = await casos.actualizarPartidas("  ", []);
    expect(idVacio).toEqual(
      fallo({
        codigo: "COTIZACION_NO_ENCONTRADA",
        mensaje: "No existe una cotización con ese identificador.",
      }),
    );

    const sinPartidas = await casos.actualizarPartidas("01ABC", []);
    expect(sinPartidas).toEqual(
      fallo({
        codigo: "PARTIDAS_INVALIDAS",
        mensaje: "Debes enviar al menos una partida para recalcular.",
      }),
    );

    const cantidadMala: PartidaEntrada[] = [
      {
        tipoPieza: "ventana_fija",
        anchoMm: 1000,
        altoMm: 1000,
        cantidad: 0,
        lineaAluminio: "linea_2",
        acabado: "natural",
        vidrio: "claro_6mm",
        notas: null,
      },
    ];
    const resMala = await casos.actualizarPartidas("01ABC", cantidadMala);
    expect(resMala).toEqual(
      fallo({
        codigo: "PARTIDAS_INVALIDAS",
        mensaje: "Cada partida debe tener una cantidad entera de al menos 1.",
      }),
    );
    const decimal = await casos.actualizarPartidas("01ABC", [{ ...cantidadMala[0], cantidad: 1.5 }]);
    expect(decimal.ok).toBe(false);
    expect(gateway.actualizarPartidas).not.toHaveBeenCalled();

    const valida: PartidaEntrada[] = [{ ...cantidadMala[0], cantidad: 1 }];
    const resOk = await casos.actualizarPartidas(" 01ABC ", valida);
    expect(resOk.ok).toBe(true);
    expect(gateway.actualizarPartidas).toHaveBeenCalledWith("01ABC", valida);
    expect(gateway.actualizarPartidas).toHaveBeenCalledWith("01ABC", valida);
  });

  it("obtenerCatalogo_DelegaEnGateway", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);
    const res = await casos.obtenerCatalogo();
    expect(res).toEqual(exito([]));
    expect(gateway.obtenerCatalogo).toHaveBeenCalledTimes(1);
  });

  it("listarCotizaciones_DelegaEnGatewayConConsulta", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const res = await casos.listarCotizaciones({ archivadas: true, cursor: "abc", limite: 10 });

    expect(res).toEqual(exito({ cotizaciones: [] }));
    expect(gateway.listarCotizaciones).toHaveBeenCalledWith({
      archivadas: true,
      cursor: "abc",
      limite: 10,
    });
  });

  it("cambiarArchivo_ValidaIdYDelegaEnGateway", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const vacio = await casos.cambiarArchivo("  ", true);
    expect(vacio).toEqual(
      fallo({
        codigo: "COTIZACION_NO_ENCONTRADA",
        mensaje: "No existe una cotización con ese identificador.",
      }),
    );
    expect(gateway.cambiarArchivo).not.toHaveBeenCalled();

    const ok = await casos.cambiarArchivo(" 01ABC ", true);
    expect(ok.ok).toBe(true);
    expect(gateway.cambiarArchivo).toHaveBeenCalledWith("01ABC", true);
  });

  it("buscarCotizaciones_ValidaFiltrosYDelegaEnGateway", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const invalida = await casos.buscarCotizaciones({ desde: "2026-12-13", hasta: "2026-12-01" });
    expect(invalida.ok).toBe(false);
    expect(gateway.buscarCotizaciones).not.toHaveBeenCalled();

    const controller = new AbortController();
    const ok = await casos.buscarCotizaciones({
      q: "  martinez ",
      estado: "por_completar",
      cursor: "cur-1",
      limite: 15,
      signal: controller.signal,
    });
    expect(ok.ok).toBe(true);
    expect(gateway.buscarCotizaciones).toHaveBeenCalledWith({
      q: "martinez",
      estado: "por_completar",
      cursor: "cur-1",
      limite: 15,
      signal: controller.signal,
    });
  });

  it("obtenerResumen_DelegaEnGateway", async () => {
    const gateway = crearGatewayFalso();
    const casos = crearCasosUsoCotizaciones(gateway);

    const res = await casos.obtenerResumen();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.valor.activas).toBe(5);
    }
    expect(gateway.obtenerResumen).toHaveBeenCalledTimes(1);
  });
});
