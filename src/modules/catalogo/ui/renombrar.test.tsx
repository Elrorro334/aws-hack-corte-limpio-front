import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import { crearCasosUsoCatalogo } from "../application/casosUso";
import type { CatalogoGateway } from "../application/puertos";
import type { CatalogoPersonal, MaterialPersonal } from "../domain/modelos";
import { agruparPorLinea } from "../domain/reglas";
import { PaginaCatalogo } from "./PaginaCatalogo";

function perfil(parcial: Partial<MaterialPersonal> & Pick<MaterialPersonal, "clave">): MaterialPersonal {
  return {
    categoria: "perfil",
    unidad: "ml",
    precioUnitario: 200,
    moneda: "MXN",
    origen: "propio",
    activo: true,
    nombre: parcial.clave,
    ...parcial,
  };
}

const BASE = perfil({ clave: "linea_3_natural", nombre: "Línea 3 natural", origen: "base" });
const PROPIO_EN_BASE = perfil({ clave: "linea_3_nogal", linea: "Linea 3", acabado: "Nogal" });
const NEGRO = perfil({ clave: "euro_negro", linea: "Euro", acabado: "Negro" });
const BLANCO = perfil({ clave: "euro_blanco", linea: "Euro", acabado: "Blanco" });

const CATALOGO: CatalogoPersonal = {
  materiales: [PROPIO_EN_BASE, BASE, NEGRO, BLANCO],
  limites: { propios: 3, maximoPropios: 200 },
};

function gateway(actualizar: CatalogoGateway["actualizar"]): CatalogoGateway {
  return {
    obtenerPersonal: vi.fn(async () => exito(CATALOGO)),
    crearVidrio: vi.fn(),
    crearPerfil: vi.fn(),
    actualizar,
    borrar: vi.fn(),
    aplicarAjusteMasivo: vi.fn(),
  };
}

function montar(actualizar: CatalogoGateway["actualizar"]) {
  const puerto = gateway(actualizar);
  render(
    <PaginaCatalogo disponible catalogoInicial={CATALOGO} casosUso={crearCasosUsoCatalogo(puerto)} />,
  );
  return puerto;
}

async function abrirLineas() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("tab", { name: "Líneas de aluminio" }));
  return user;
}

describe("edición de líneas existentes", () => {
  it("agrupaLosAcabadosPropiosDentroDeLaLineaBaseSinImportarAcentosNiOrden", () => {
    const grupos = agruparPorLinea(CATALOGO.materiales);

    expect(grupos.map((g) => [g.nombreLinea, g.claveLinea, g.esPropia, g.renombrable])).toEqual([
      ["Euro", "propia:euro", true, true],
      ["Línea 3", "linea_3", true, false],
    ]);
    expect(grupos[1].acabados.map((a) => a.nombreAcabado)).toEqual(["Natural", "Nogal"]);
    expect(agruparPorLinea([BASE])[0]).toMatchObject({ esPropia: false, renombrable: false });
  });

  it("ofreceAgregarAcabadoEnLineasBaseYRenombrarSoloLasPropias", async () => {
    montar(vi.fn());
    const user = await abrirLineas();
    const base = screen.getByRole("region", { name: "Línea Línea 3" });

    expect(within(base).queryByRole("button", { name: "Renombrar línea" })).not.toBeInTheDocument();
    expect(within(base).queryByRole("button", { name: "Editar nombre de linea_3_natural" })).not.toBeInTheDocument();
    await user.click(within(base).getByRole("button", { name: /Agregar acabado/i }));
    expect(screen.getByRole("dialog", { name: "Agregar acabado a Línea 3" })).toBeInTheDocument();
  });

  it("renombraTodosLosAcabadosDeUnaLineaPropiaYRecarga", async () => {
    const actualizar = vi.fn(async () => exito(NEGRO));
    const puerto = montar(actualizar);
    const user = await abrirLineas();

    await user.click(screen.getByRole("button", { name: "Renombrar línea" }));
    const dialogo = screen.getByRole("dialog", { name: "Renombrar línea Euro" });
    const campo = within(dialogo).getByLabelText("Nombre de la línea");
    await user.clear(campo);
    await user.type(campo, " Euro 45 ");
    await user.click(within(dialogo).getByRole("button", { name: "Guardar nombre" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(actualizar.mock.calls).toEqual([
      ["perfil", "euro_blanco", { linea: "Euro 45" }],
      ["perfil", "euro_negro", { linea: "Euro 45" }],
    ]);
    expect(puerto.obtenerPersonal).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("Nombre actualizado a Euro 45.").length).toBeGreaterThan(0);
  });

  it("editaElNombreDeUnAcabadoYMuestraElErrorDeDuplicado", async () => {
    const actualizar = vi.fn(async () =>
      fallo({ codigo: "MATERIAL_DUPLICADO" as const, mensaje: "x" }),
    );
    const puerto = montar(actualizar);
    const user = await abrirLineas();

    await user.click(screen.getAllByRole("button", { name: "Editar nombre de linea_3_nogal" })[0]);
    const dialogo = screen.getByRole("dialog", { name: "Editar acabado Nogal" });
    const campo = within(dialogo).getByLabelText("Nombre del acabado");
    await user.clear(campo);
    await user.type(campo, "Natural");
    await user.click(within(dialogo).getByRole("button", { name: "Guardar nombre" }));

    expect(await within(dialogo).findByRole("alert")).toHaveTextContent(
      "Ya existe un material con ese nombre en tu catálogo",
    );
    expect(actualizar).toHaveBeenCalledWith("perfil", "linea_3_nogal", { acabado: "Natural" });
    expect(puerto.obtenerPersonal).not.toHaveBeenCalled();

    await user.type(campo, " mate");
    expect(within(dialogo).queryByRole("alert")).not.toBeInTheDocument();
    await user.clear(campo);
    await user.click(within(dialogo).getByRole("button", { name: "Guardar nombre" }));
    expect(await within(dialogo).findByRole("alert")).toHaveTextContent("acabado");
    expect(actualizar).toHaveBeenCalledTimes(1);
  });

  it("cierraSinLlamarSiElNombreNoCambiaOSeCancela", async () => {
    const actualizar = vi.fn();
    montar(actualizar);
    const user = await abrirLineas();

    await user.click(screen.getAllByRole("button", { name: "Editar nombre de euro_negro" })[1]);
    await user.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Renombrar línea" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(actualizar).not.toHaveBeenCalled();
  });

  it("ignoraEspaciosAlCompararYBloqueaMientrasGuarda", async () => {
    let resolver: (valor: ReturnType<typeof exito<MaterialPersonal>>) => void = () => undefined;
    const actualizar = vi.fn(
      () => new Promise<ReturnType<typeof exito<MaterialPersonal>>>((r) => (resolver = r)),
    );
    montar(actualizar);
    const user = await abrirLineas();

    await user.click(screen.getAllByRole("button", { name: "Editar nombre de euro_negro" })[0]);
    await user.type(screen.getByLabelText("Nombre del acabado"), "  ");
    await user.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Editar nombre de euro_negro" })[0]);
    await user.type(screen.getByLabelText("Nombre del acabado"), " mate");
    await user.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(screen.getByRole("button", { name: "Guardar nombre" })).toBeDisabled();
    expect(screen.getByLabelText("Nombre del acabado")).toBeDisabled();
    resolver(exito(NEGRO));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(actualizar).toHaveBeenCalledTimes(1);
  });
});
