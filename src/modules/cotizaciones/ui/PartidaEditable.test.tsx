import { render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCotizaciones } from "../application/casosUso";
import { construirOpcionesCatalogo } from "../domain/catalogo";
import type { MaterialCatalogo, Partida } from "../domain/modelos";
import { PartidaEditable } from "./PartidaEditable";
import { useCatalogo } from "./useCatalogo";

function material(clave: string, nombre: string, categoria: MaterialCatalogo["categoria"]): MaterialCatalogo {
  return { clave, nombre, categoria, unidad: "ml", precioUnitario: 100, moneda: "MXN" };
}

const MATERIALES: MaterialCatalogo[] = [
  material("claro_6mm", "Vidrio claro 6 mm", "vidrio"),
  material("esmerilado_6mm", "Vidrio esmerilado 6 mm", "vidrio"),
  material("linea_2_natural", "Perfil línea 2 natural", "perfil"),
  material("linea_2_blanco", "Perfil línea 2 blanco", "perfil"),
  material("linea_3_negro", "Perfil línea 3 negro", "perfil"),
];

const CATALOGO = construirOpcionesCatalogo(MATERIALES);

function crearPartida(overrides?: Partial<Partida>): Partida {
  return {
    id: "p1",
    tipoPieza: "ventana_corrediza",
    anchoMm: 1500,
    altoMm: 1200,
    cantidad: 2,
    lineaAluminio: "linea_2_natural",
    acabado: "natural",
    vidrio: "claro_6mm",
    notas: null,
    estado: "sin_precio",
    preguntas: [],
    materialesFaltantes: ["perfil:linea_2_natural_natural"],
    areaVidrioM2: 3.6,
    metrosLinealesPerfil: 21.6,
    importe: null,
    ...overrides,
  };
}

function opciones(etiqueta: string): string[] {
  return within(screen.getByLabelText(etiqueta))
    .getAllByRole("option")
    .map((o) => o.textContent ?? "");
}

describe("PartidaEditable con combos del catálogo", () => {
  it("MuestraCombosDelCatalogoYCorrigeLaLineaConAcabadoPegado", async () => {
    const user = userEvent.setup();
    const onGuardar = vi.fn(async () => {});
    render(
      <PartidaEditable
        partida={crearPartida()}
        guardando={false}
        onGuardar={onGuardar}
        onCancelar={vi.fn()}
        catalogo={CATALOGO}
      />,
    );

    expect(screen.getByLabelText("Línea de aluminio").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Acabado").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Vidrio").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Línea de aluminio")).toHaveValue("linea_2");
    expect(screen.getByLabelText("Acabado")).toHaveValue("natural");
    expect(opciones("Línea de aluminio")).toEqual(["Sin especificar", "Línea 2", "Línea 3"]);
    expect(opciones("Acabado")).toEqual(["Sin especificar", "Blanco", "Natural"]);
    expect(opciones("Vidrio")).toEqual(["Sin especificar", "Vidrio claro 6 mm", "Vidrio esmerilado 6 mm"]);

    await user.click(screen.getByRole("button", { name: "Guardar y recalcular" }));
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ lineaAluminio: "linea_2", acabado: "natural", vidrio: "claro_6mm" }),
    );
  });

  it("AlCambiarDeLinea_AjustaElAcabadoSegunLoDisponible", async () => {
    const user = userEvent.setup();
    const onGuardar = vi.fn(async () => {});
    render(
      <PartidaEditable
        partida={crearPartida()}
        guardando={false}
        onGuardar={onGuardar}
        onCancelar={vi.fn()}
        catalogo={CATALOGO}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Acabado"), "blanco");
    await user.selectOptions(screen.getByLabelText("Línea de aluminio"), "linea_3");
    expect(screen.getByLabelText("Acabado")).toHaveValue("negro");
    expect(opciones("Acabado")).toEqual(["Sin especificar", "Negro"]);

    await user.selectOptions(screen.getByLabelText("Línea de aluminio"), "linea_2");
    expect(screen.getByLabelText("Acabado")).toHaveValue("");

    await user.selectOptions(screen.getByLabelText("Acabado"), "blanco");
    await user.selectOptions(screen.getByLabelText("Línea de aluminio"), "linea_2");
    expect(screen.getByLabelText("Acabado")).toHaveValue("blanco");

    await user.selectOptions(screen.getByLabelText("Línea de aluminio"), "");
    expect(screen.getByLabelText("Acabado")).toHaveValue("");
    expect(opciones("Acabado")).toEqual(["Sin especificar"]);

    await user.selectOptions(screen.getByLabelText("Vidrio"), "esmerilado_6mm");
    await user.click(screen.getByRole("button", { name: "Guardar y recalcular" }));
    expect(onGuardar).toHaveBeenCalledWith(
      expect.objectContaining({ lineaAluminio: null, acabado: null, vidrio: "esmerilado_6mm" }),
    );
  });

  it("ConservaValoresFueraDelCatalogoMarcados", () => {
    render(
      <PartidaEditable
        partida={crearPartida({ lineaAluminio: "linea_9", acabado: "oro", vidrio: "templado_10mm" })}
        guardando
        onGuardar={vi.fn(async () => {})}
        onCancelar={vi.fn()}
        catalogo={CATALOGO}
      />,
    );

    expect(screen.getByLabelText("Línea de aluminio")).toHaveValue("linea_9");
    expect(screen.getByLabelText("Acabado")).toHaveValue("oro");
    expect(screen.getByLabelText("Vidrio")).toHaveValue("templado_10mm");
    expect(opciones("Línea de aluminio")).toContain("linea_9 (fuera del catálogo)");
    expect(opciones("Acabado")).toEqual(["Sin especificar", "oro (fuera del catálogo)"]);
    expect(opciones("Vidrio")).toContain("templado_10mm (fuera del catálogo)");
    expect(screen.getByLabelText("Línea de aluminio")).toBeDisabled();
    expect(screen.getByLabelText("Acabado")).toBeDisabled();
    expect(screen.getByLabelText("Vidrio")).toBeDisabled();
  });

  it("SinCatalogoUsaCamposDeTextoYNoTocaLaLinea", () => {
    render(
      <PartidaEditable
        partida={crearPartida()}
        guardando={false}
        onGuardar={vi.fn(async () => {})}
        onCancelar={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Línea de aluminio").tagName).toBe("INPUT");
    expect(screen.getByLabelText("Línea de aluminio")).toHaveValue("linea_2_natural");
    expect(screen.getByLabelText("Vidrio").tagName).toBe("INPUT");
  });

  it("SoloVidriosEnCatalogo_UsaComboSoloParaVidrio", () => {
    render(
      <PartidaEditable
        partida={crearPartida({ lineaAluminio: null, acabado: null, vidrio: null })}
        guardando={false}
        onGuardar={vi.fn(async () => {})}
        onCancelar={vi.fn()}
        catalogo={construirOpcionesCatalogo([MATERIALES[0]])}
      />,
    );

    expect(screen.getByLabelText("Línea de aluminio").tagName).toBe("INPUT");
    expect(screen.getByLabelText("Línea de aluminio")).toHaveValue("");
    expect(screen.getByLabelText("Acabado").tagName).toBe("INPUT");
    expect(screen.getByLabelText("Vidrio").tagName).toBe("SELECT");
    expect(screen.getByLabelText("Vidrio")).toHaveValue("");
  });
});

describe("useCatalogo", () => {
  function casos(obtenerCatalogo: CasosUsoCotizaciones["obtenerCatalogo"]): CasosUsoCotizaciones {
    return {
      generarBorrador: vi.fn(),
      obtenerCotizacion: vi.fn(),
      actualizarPartidas: vi.fn(),
      obtenerCatalogo,
    } as unknown as CasosUsoCotizaciones;
  }

  it("CargaLasOpcionesDelCatalogo", async () => {
    const { result } = renderHook(() => useCatalogo(casos(vi.fn(async () => exito(MATERIALES)))));
    expect(result.current.lineas).toEqual([]);
    await waitFor(() => expect(result.current.lineas).toHaveLength(2));
    expect(result.current.vidrios).toHaveLength(2);
  });

  it("SiFallaElCatalogoDejaListasVacias", async () => {
    const obtener = vi.fn(async () => fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "x" }));
    const { result } = renderHook(() => useCatalogo(casos(obtener)));
    await waitFor(() => expect(obtener).toHaveBeenCalled());
    expect(result.current).toEqual({ lineas: [], acabadosPorLinea: {}, vidrios: [] });
  });

  it("NoActualizaDespuesDeDesmontar", async () => {
    let resolver: (v: Awaited<ReturnType<CasosUsoCotizaciones["obtenerCatalogo"]>>) => void = () => {};
    const obtener = vi.fn(
      () => new Promise<Awaited<ReturnType<CasosUsoCotizaciones["obtenerCatalogo"]>>>((r) => (resolver = r)),
    );
    const { result, unmount } = renderHook(() => useCatalogo(casos(obtener)));
    unmount();
    resolver(exito(MATERIALES));
    await Promise.resolve();
    expect(result.current.lineas).toEqual([]);
  });
});
