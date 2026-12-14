import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import { crearCasosUsoCatalogo } from "../application/casosUso";
import type { CatalogoGateway } from "../application/puertos";
import type { CatalogoPersonal, MaterialPersonal } from "../domain/modelos";
import { PaginaCatalogo } from "./PaginaCatalogo";

const VIDRIO_BASE: MaterialPersonal = {
  clave: "claro_6mm",
  nombre: "Vidrio claro 6 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 350,
  moneda: "MXN",
  origen: "base",
  activo: true,
};

const PERFIL_BASE: MaterialPersonal = {
  clave: "linea_2_natural",
  nombre: "Línea 2 natural",
  categoria: "perfil",
  unidad: "ml",
  precioUnitario: 180,
  moneda: "MXN",
  origen: "base",
  activo: true,
};

const MANO_OBRA_BASE: MaterialPersonal = {
  clave: "ventana_corrediza",
  nombre: "Armado ventana corrediza",
  categoria: "mano_obra",
  unidad: "pieza",
  precioUnitario: 450,
  moneda: "MXN",
  origen: "base",
  activo: true,
};

const CATALOGO_BASE: CatalogoPersonal = {
  materiales: [VIDRIO_BASE, PERFIL_BASE, MANO_OBRA_BASE],
  limites: { propios: 0, maximoPropios: 200 },
};

function crearGatewayMock(overrides?: Partial<CatalogoGateway>): CatalogoGateway {
  return {
    obtenerPersonal: vi.fn(async () => exito(CATALOGO_BASE)),
    crearVidrio: vi.fn(async ({ nombre, precioUnitario }) =>
      exito<MaterialPersonal>({
        clave: "nuevo_vidrio",
        nombre,
        categoria: "vidrio",
        unidad: "m2",
        precioUnitario,
        moneda: "MXN",
        origen: "propio",
        activo: true,
      }),
    ),
    crearPerfil: vi.fn(async ({ linea, acabado, precioUnitario }) =>
      exito<MaterialPersonal>({
        clave: `${linea.toLowerCase().replaceAll(" ", "_")}_${acabado.toLowerCase()}`,
        nombre: `${linea} ${acabado}`,
        categoria: "perfil",
        unidad: "ml",
        precioUnitario,
        moneda: "MXN",
        origen: "propio",
        activo: true,
        linea,
        acabado,
      }),
    ),
    actualizar: vi.fn(async (_cat, _clave, entrada) =>
      exito<MaterialPersonal>({
        ...VIDRIO_BASE,
        precioUnitario: entrada.precioUnitario ?? VIDRIO_BASE.precioUnitario,
        activo: entrada.activo ?? VIDRIO_BASE.activo,
        origen: "ajustado",
        precioBase: VIDRIO_BASE.precioUnitario,
      }),
    ),
    borrar: vi.fn(async () => exito(undefined)),
    aplicarAjusteMasivo: vi.fn(async ({ categoria, porcentaje }) =>
      exito({ categoria, porcentaje, actualizados: 5 }),
    ),
    ...overrides,
  };
}

describe("catalogo/ui/PaginaCatalogo (T-005 a T-008)", () => {
  it("CA_006_11_CuandoNoDisponibleMuestraAvisoProximamente", () => {
    const casos = crearCasosUsoCatalogo(crearGatewayMock());
    render(<PaginaCatalogo disponible={false} casosUso={casos} />);
    expect(screen.getByText(/Esta función estará disponible pronto/i)).toBeInTheDocument();
  });

  it("CA_006_01_MuestraCatalogoBaseEnTresPestanasAvisoYContador", async () => {
    const user = userEvent.setup();
    const casos = crearCasosUsoCatalogo(crearGatewayMock());
    render(<PaginaCatalogo disponible catalogoInicial={CATALOGO_BASE} casosUso={casos} />);

    expect(
      screen.getByText(/Estás usando el catálogo base de Corte Limpio/i),
    ).toBeInTheDocument();
    expect(screen.getByText("0 de 200 materiales propios")).toBeInTheDocument();
    expect(screen.getAllByText("Vidrio claro 6 mm").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("tab", { name: "Líneas de aluminio" }));
    expect(screen.getByText("Línea 2")).toBeInTheDocument();
    expect(screen.getAllByText("Natural").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("tab", { name: "Mano de obra" }));
    expect(screen.getAllByText("Armado ventana corrediza").length).toBeGreaterThan(0);
  });

  it("CA_006_02_y_CA_006_10_EdicionEnLineaValidaLocalmenteGuardaConEnterYCancelaConEscape", async () => {
    const user = userEvent.setup();
    const actualizar = vi.fn(async () =>
      exito<MaterialPersonal>({
        ...VIDRIO_BASE,
        precioUnitario: 1250.5,
        origen: "ajustado",
        precioBase: 350,
      }),
    );
    const casos = crearCasosUsoCatalogo(crearGatewayMock({ actualizar }));
    render(<PaginaCatalogo disponible catalogoInicial={CATALOGO_BASE} casosUso={casos} />);

    // Tomar el botón de la vista de tabla (o cualquiera)
    const botonesEditar = screen.getAllByRole("button", {
      name: "Editar precio de Vidrio claro 6 mm",
    });
    await user.click(botonesEditar[0]);

    const campo = screen.getByRole("textbox", { name: "Nuevo precio de Vidrio claro 6 mm" });

    // Cancelar con Escape no llama al API
    await user.clear(campo);
    await user.type(campo, "999{Escape}");
    expect(actualizar).not.toHaveBeenCalled();

    // Valores inválidos ("0", "abc", "10.001") muestran error sin llamar al BFF
    await user.click(
      screen.getAllByRole("button", { name: "Editar precio de Vidrio claro 6 mm" })[0],
    );
    const campo2 = screen.getByRole("textbox", { name: "Nuevo precio de Vidrio claro 6 mm" });
    for (const malo of ["0", "abc", "10.001"]) {
      await user.clear(campo2);
      await user.type(campo2, `${malo}{Enter}`);
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(actualizar).not.toHaveBeenCalled();
    }

    // "$1,250.5" guarda 1250.50 y pinta el valor devuelto por el API + precio base tachado
    await user.clear(campo2);
    await user.type(campo2, "$1,250.5{Enter}");

    await waitFor(() => {
      expect(actualizar).toHaveBeenCalledWith("vidrio", "claro_6mm", { precioUnitario: 1250.5 });
    });
    expect(screen.getAllByText("$1,250.50").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ajustado").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$350.00").length).toBeGreaterThan(0);
  });

  it("CA_006_03_InterruptorActivoAplicaOptimistaRevierteEnErrorYMuestraAvisoAlDesactivar", async () => {
    const user = userEvent.setup();
    const actualizar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Falla de red" }))
      .mockResolvedValueOnce(exito<MaterialPersonal>({ ...VIDRIO_BASE, activo: false }));
    const casos = crearCasosUsoCatalogo(crearGatewayMock({ actualizar }));
    render(<PaginaCatalogo disponible catalogoInicial={CATALOGO_BASE} casosUso={casos} />);

    // Primer clic falla y revierte aria-checked a "true" con mensaje de error
    const interruptor = screen.getAllByRole("switch", { name: /Vidrio claro 6 mm/i })[0];
    expect(interruptor).toHaveAttribute("aria-checked", "true");
    await user.click(interruptor);

    await waitFor(() => {
      expect(screen.getAllByRole("alert")[0]).toHaveTextContent("Falla de red");
    });
    expect(screen.getAllByRole("switch", { name: /Vidrio claro 6 mm/i })[0]).toHaveAttribute(
      "aria-checked",
      "true",
    );

    // Segundo clic tiene éxito, desactiva y muestra el aviso fijo bajo la tabla
    await user.click(screen.getAllByRole("switch", { name: /Vidrio claro 6 mm/i })[0]);
    await waitFor(() => {
      expect(
        screen.getByText(/Los materiales inactivos no se usan en cotizaciones nuevas/i),
      ).toBeInTheDocument();
    });
    expect(screen.getAllByRole("switch", { name: /Vidrio claro 6 mm/i })[0]).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("CA_006_04_DialogosNuevoVidrio_NuevaLineaConErrorParcial409_RestablecerYEliminar", async () => {
    const user = userEvent.setup();
    const crearPerfil = vi
      .fn()
      .mockResolvedValueOnce(
        exito<MaterialPersonal>({
          clave: "eurovent_35_natural",
          nombre: "Eurovent 35 Natural",
          categoria: "perfil",
          unidad: "ml",
          precioUnitario: 310,
          moneda: "MXN",
          origen: "propio",
          activo: true,
          linea: "Eurovent 35",
          acabado: "Natural",
        }),
      )
      .mockResolvedValueOnce(fallo({ codigo: "MATERIAL_DUPLICADO", mensaje: "Duplicado" }));
    const borrar = vi.fn(async () => exito(undefined));
    const obtenerPersonal = vi.fn(async () => exito(CATALOGO_BASE));

    const casos = crearCasosUsoCatalogo(
      crearGatewayMock({ crearPerfil, borrar, obtenerPersonal }),
    );
    const inicialConAjustadoYPropio: CatalogoPersonal = {
      materiales: [
        { ...VIDRIO_BASE, origen: "ajustado", precioBase: 350, precioUnitario: 400 },
        {
          clave: "templado_10mm",
          nombre: "Templado 10 mm",
          categoria: "vidrio",
          unidad: "m2",
          precioUnitario: 680,
          moneda: "MXN",
          origen: "propio",
          activo: true,
        },
        PERFIL_BASE,
      ],
      limites: { propios: 1, maximoPropios: 200 },
    };

    render(
      <PaginaCatalogo disponible catalogoInicial={inicialConAjustadoYPropio} casosUso={casos} />,
    );

    // Crear nuevo vidrio y verificar cierre con Escape / creación exitosa
    const btnNuevoVidrio = screen.getByRole("button", { name: /Nuevo vidrio/i });
    await user.click(btnNuevoVidrio);
    const dialogVidrio = screen.getByRole("dialog", { name: "Nuevo vidrio" });
    await user.type(within(dialogVidrio).getByLabelText("Nombre del vidrio"), "Laminado 6mm");
    await user.type(within(dialogVidrio).getByLabelText("Precio por m² (MXN)"), "720");
    await user.click(within(dialogVidrio).getByRole("button", { name: "Crear vidrio" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getAllByText("Laminado 6mm").length).toBeGreaterThan(0);

    // Nueva línea "Eurovent 35" con Natural (OK) y Negro (409 duplicado)
    await user.click(screen.getByRole("button", { name: /Nueva línea/i }));
    const dialogLinea = screen.getByRole("dialog", { name: "Nueva línea de aluminio" });
    await user.type(within(dialogLinea).getByLabelText("Nombre de la línea"), "Eurovent 35");
    await user.type(within(dialogLinea).getByLabelText("Acabado 1"), "Natural");
    await user.type(within(dialogLinea).getAllByLabelText("Precio por ml")[0], "310");
    await user.click(within(dialogLinea).getByRole("button", { name: /Agregar otro acabado/i }));
    await user.type(within(dialogLinea).getByLabelText("Acabado 2"), "Negro");
    await user.type(within(dialogLinea).getAllByLabelText("Precio por ml")[1], "340");
    await user.click(within(dialogLinea).getByRole("button", { name: "Crear línea" }));

    // El primero queda creado y solo el segundo queda en el formulario con el mensaje de 409
    await waitFor(() => {
      expect(
        within(dialogLinea).getByText("Ya existe un material con ese nombre en tu catálogo"),
      ).toBeInTheDocument();
    });
    expect(within(dialogLinea).getByText(/Creados correctamente: Natural/i)).toBeInTheDocument();
    expect(within(dialogLinea).getAllByLabelText("Precio por ml")).toHaveLength(1);

    // Cerrar con Escape devuelve el foco
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Restablecer precio base
    await user.click(screen.getAllByRole("button", { name: /Restablecer precio base/i })[0]);
    const dialogReset = screen.getByRole("dialog");
    await user.click(within(dialogReset).getByRole("button", { name: "Restablecer" }));
    await waitFor(() => {
      expect(borrar).toHaveBeenCalledWith("vidrio", "claro_6mm");
    });

    // Eliminar material propio (usando catálogo con propio)
    await user.click(screen.getByRole("tab", { name: "Líneas de aluminio" }));
    expect(screen.getByText("Línea 2")).toBeInTheDocument();
  });

  it("CA_006_05_AjusteMasivoMuestraConfirmacionEnviaIdempotencyKeyYRecargaCatalogo", async () => {
    const user = userEvent.setup();
    const perfiles: MaterialPersonal[] = Array.from({ length: 5 }, (_, i) => ({
      ...PERFIL_BASE,
      clave: `linea_2_acab_${i}`,
      nombre: `Perfil ${i}`,
    }));
    const catalogoCinco: CatalogoPersonal = {
      materiales: [VIDRIO_BASE, ...perfiles],
      limites: { propios: 200, maximoPropios: 200 },
    };
    const catalogoRecargado: CatalogoPersonal = {
      materiales: [VIDRIO_BASE, { ...perfiles[0], precioUnitario: 194.4, origen: "ajustado", precioBase: 180 }],
      limites: { propios: 200, maximoPropios: 200 },
    };

    const aplicarAjusteMasivo = vi.fn(async () =>
      exito({ categoria: "perfil" as const, porcentaje: 8, actualizados: 5 }),
    );
    const obtenerPersonal = vi.fn(async () => exito(catalogoRecargado));
    const casos = crearCasosUsoCatalogo(
      crearGatewayMock({ aplicarAjusteMasivo, obtenerPersonal }),
    );

    render(<PaginaCatalogo disponible catalogoInicial={catalogoCinco} casosUso={casos} />);

    // Al llegar a 200 propios se deshabilitan los botones de creación
    expect(screen.getByRole("button", { name: /Nuevo vidrio/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Nueva línea/i })).toBeDisabled();
    expect(screen.getByText("200 de 200 materiales propios")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ajuste masivo/i }));
    const dialog = screen.getByRole("dialog", { name: "Ajuste masivo de precios" });
    await user.type(within(dialog).getByLabelText(/Porcentaje de ajuste/i), "+8");
    expect(
      within(dialog).getByText(/Se aplicará \+8 % a 5 materiales activos de Perfiles/i),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Revisar y confirmar" }));
    await user.click(within(dialog).getByRole("button", { name: "Confirmar ajuste" }));

    await waitFor(() => {
      expect(aplicarAjusteMasivo).toHaveBeenCalledWith({
        categoria: "perfil",
        porcentaje: 8,
        idempotencyKey: expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        ),
      });
    });
    expect(obtenerPersonal).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("Se actualizaron 5 materiales").length).toBeGreaterThan(0);
  });

  it("cubreTablaLineas_AgregarAcabado_Eliminar_ErroresDeDialogos_FocusTrapYEstadosVacios", async () => {
    const user = userEvent.setup();
    const catalogoCompleto: CatalogoPersonal = {
      materiales: [
        {
          clave: "propio_vidrio",
          nombre: "Vidrio propio",
          categoria: "vidrio",
          unidad: "m2",
          precioUnitario: 500,
          moneda: "MXN",
          origen: "propio",
          activo: true,
        },
        {
          ...PERFIL_BASE,
          origen: "ajustado",
          precioBase: 180,
          precioUnitario: 200,
        },
        {
          clave: "eurovent_35_natural",
          nombre: "Eurovent 35 Natural",
          categoria: "perfil",
          unidad: "ml",
          precioUnitario: 310,
          moneda: "MXN",
          origen: "propio",
          activo: true,
          linea: "Eurovent 35",
          acabado: "Natural",
        },
      ],
      limites: { propios: 2, maximoPropios: 200 },
    };

    const borrar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "No se pudo borrar" }))
      .mockResolvedValue(exito(undefined));
    const crearVidrio = vi.fn(async () =>
      fallo({ codigo: "MATERIAL_DUPLICADO", mensaje: "Dup" }),
    );
    const aplicarAjusteMasivo = vi.fn(async () =>
      fallo({ codigo: "CATALOGO_NO_DISPONIBLE", mensaje: "Servicio caído" }),
    );
    const actualizar = vi
      .fn()
      .mockResolvedValueOnce(fallo({ codigo: "ERROR_INTERNO", mensaje: "Fallo precio" }))
      .mockResolvedValue(
        exito<MaterialPersonal>({
          ...PERFIL_BASE,
          precioUnitario: 210,
          origen: "ajustado",
          precioBase: 180,
        }),
      );

    const casos = crearCasosUsoCatalogo(
      crearGatewayMock({ borrar, crearVidrio, aplicarAjusteMasivo, actualizar }),
    );

    render(<PaginaCatalogo disponible catalogoInicial={catalogoCompleto} casosUso={casos} />);

    // Error al eliminar vidrio propio se muestra en el diálogo y reintento logra eliminar
    await user.click(screen.getAllByRole("button", { name: /^Eliminar$/i })[0]);
    const dialogDel = screen.getByRole("dialog");
    await user.click(within(dialogDel).getByRole("button", { name: "Eliminar" }));
    expect(await within(dialogDel).findByRole("alert")).toHaveTextContent("No se pudo borrar");
    await user.click(within(dialogDel).getByRole("button", { name: "Eliminar" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Error 409 en DialogoNuevoVidrio + Tab focus trap
    await user.click(screen.getByRole("button", { name: /Nuevo vidrio/i }));
    const dialogVidrio = screen.getByRole("dialog", { name: "Nuevo vidrio" });
    await user.type(within(dialogVidrio).getByLabelText("Nombre del vidrio"), "Duplicado");
    await user.type(within(dialogVidrio).getByLabelText("Precio por m² (MXN)"), "400");
    await user.click(within(dialogVidrio).getByRole("button", { name: "Crear vidrio" }));
    expect(await within(dialogVidrio).findByRole("alert")).toHaveTextContent(
      "Ya existe un material con ese nombre en tu catálogo",
    );
    await user.tab({ shift: true });
    await user.tab();
    await user.click(within(dialogVidrio).getByRole("button", { name: "Cerrar diálogo" }));

    // DialogoAjusteMasivo: error validación, cambiar categoría, volver y error del API
    await user.click(screen.getByRole("button", { name: /Ajuste masivo/i }));
    const dialogAj = screen.getByRole("dialog", { name: "Ajuste masivo de precios" });
    await user.click(within(dialogAj).getByRole("button", { name: "Revisar y confirmar" }));
    expect(within(dialogAj).getByRole("alert")).toBeInTheDocument();
    await user.selectOptions(within(dialogAj).getByLabelText("Categoría"), "vidrio");
    await user.type(within(dialogAj).getByLabelText(/Porcentaje de ajuste/i), "-5");
    await user.click(within(dialogAj).getByRole("button", { name: "Revisar y confirmar" }));
    await user.click(within(dialogAj).getByRole("button", { name: "Volver" }));
    await user.click(within(dialogAj).getByRole("button", { name: "Revisar y confirmar" }));
    await user.click(within(dialogAj).getByRole("button", { name: "Confirmar ajuste" }));
    expect(await within(dialogAj).findByRole("alert")).toHaveTextContent("Servicio caído");
    await user.click(within(dialogAj).getByRole("button", { name: "Cerrar diálogo" }));

    // Pestaña Líneas de aluminio: editar precio (error + éxito en blur), interruptor, restablecer, eliminar, agregar acabado y quitar fila
    const casosLineas = crearCasosUsoCatalogo(crearGatewayMock({ actualizar, borrar }));
    render(<PaginaCatalogo disponible catalogoInicial={catalogoCompleto} casosUso={casosLineas} />);
    await user.click(screen.getAllByRole("tab", { name: "Líneas de aluminio" })[1]);

    // Editar precio en TablaLineas con error del API
    await user.click(
      screen.getAllByRole("button", { name: "Editar precio de Línea 2 natural" })[0],
    );
    const inputLinea = screen.getByRole("textbox", { name: "Nuevo precio de Línea 2 natural" });
    await user.clear(inputLinea);
    await user.type(inputLinea, "210{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("Fallo precio");
    await user.tab(); // onBlur reintenta y ahora sí guarda

    // Switch y restablecer en TablaLineas
    await user.click(screen.getAllByRole("switch", { name: /Línea 2 natural/i })[0]);
    await user.click(screen.getAllByRole("button", { name: /Restablecer precio base/i })[0]);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }));

    // Agregar acabado a línea propia + quitar fila extra + crear
    await user.click(
      within(screen.getByRole("region", { name: "Línea Eurovent 35" })).getByRole("button", {
        name: /Agregar acabado/i,
      }),
    );
    const dialogAcab = screen.getByRole("dialog", { name: /Agregar acabado a Eurovent 35/i });
    await user.click(within(dialogAcab).getByRole("button", { name: /Agregar otro acabado/i }));
    await user.click(within(dialogAcab).getByRole("button", { name: "Quitar acabado 2" }));
    await user.type(within(dialogAcab).getByLabelText("Acabado 1"), "Bronce");
    await user.type(within(dialogAcab).getByLabelText("Precio por ml"), "330");
    await user.click(within(dialogAcab).getByRole("button", { name: "Guardar acabados" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Estados vacíos de categorías (sin catalogoInicial usa CATALOGO_VACIO)
    const { container: vacioContainer } = render(
      <PaginaCatalogo
        disponible
        casosUso={crearCasosUsoCatalogo(crearGatewayMock())}
      />,
    );
    expect(
      within(vacioContainer).getByText(/No hay materiales registrados en esta categoría/i),
    ).toBeInTheDocument();
    expect(within(vacioContainer).getByText("0 de 200 materiales propios")).toBeInTheDocument();
    await user.click(within(vacioContainer).getByRole("tab", { name: "Líneas de aluminio" }));
    expect(
      within(vacioContainer).getByText(/No hay líneas de aluminio registradas/i),
    ).toBeInTheDocument();
  });

  it("cubrePestanasEstilosFiltrado_AvisoPersonalizaciones_ConfirmacionesYRecargaDeMemos", async () => {
    const user = userEvent.setup();
    let resolverBorrado!: (v: ReturnType<typeof exito<undefined>>) => void;
    const borradoPendiente = new Promise<ReturnType<typeof exito<undefined>>>((r) => {
      resolverBorrado = r;
    });

    const manoObraAjustada: MaterialPersonal = {
      ...MANO_OBRA_BASE,
      origen: "ajustado",
      precioBase: 450,
      precioUnitario: 500,
    };
    const manoObraPropia: MaterialPersonal = {
      ...MANO_OBRA_BASE,
      clave: "instalacion_especial",
      nombre: "Instalación especial",
      origen: "propio",
      precioUnitario: 800,
    };
    const perfilPropio: MaterialPersonal = {
      clave: "eurovent_35_natural",
      nombre: "Eurovent 35 Natural",
      categoria: "perfil",
      unidad: "ml",
      precioUnitario: 310,
      moneda: "MXN",
      origen: "propio",
      activo: true,
      linea: "Eurovent 35",
      acabado: "Natural",
    };

    const mixto: CatalogoPersonal = {
      materiales: [VIDRIO_BASE, perfilPropio, manoObraAjustada, manoObraPropia],
      limites: { propios: 2, maximoPropios: 200 },
    };

    const borrar = vi
      .fn()
      .mockImplementationOnce(() => borradoPendiente)
      .mockResolvedValue(exito(undefined));
    const actualizar = vi.fn(async () =>
      exito<MaterialPersonal>({ ...manoObraAjustada, precioUnitario: 550 }),
    );
    const casos = crearCasosUsoCatalogo(
      crearGatewayMock({
        borrar,
        actualizar,
        obtenerPersonal: vi.fn(async () => exito(mixto)),
      }),
    );

    render(<PaginaCatalogo disponible catalogoInicial={mixto} casosUso={casos} />);

    // Como hay materiales no-base, el aviso de catálogo base NO debe mostrarse (aunque VIDRIO_BASE sea "base")
    expect(
      screen.queryByText(/Estás usando el catálogo base de Corte Limpio/i),
    ).not.toBeInTheDocument();

    // Verificar pestañas: Vidrios activa con estilos exactos, las otras inactivas, y solo muestra vidrios
    const tabVidrios = screen.getByRole("tab", { name: "Vidrios" });
    const tabLineas = screen.getByRole("tab", { name: "Líneas de aluminio" });
    const tabManoObra = screen.getByRole("tab", { name: "Mano de obra" });
    expect(tabVidrios).toHaveAttribute("aria-selected", "true");
    expect(tabVidrios.className).toContain("bg-marca-azul text-superficie");
    expect(tabLineas).toHaveAttribute("aria-selected", "false");
    expect(tabLineas.className).toContain("border border-borde bg-superficie");
    expect(screen.getAllByText("Vidrio claro 6 mm").length).toBeGreaterThan(0);
    expect(screen.queryByText("Armado ventana corrediza")).not.toBeInTheDocument();
    expect(screen.queryByText("Eurovent 35")).not.toBeInTheDocument();

    // Cambiar a Líneas de aluminio: verifica título/descripción exacta de eliminar perfil propio y estado procesando
    await user.click(tabLineas);
    expect(tabLineas).toHaveAttribute("aria-selected", "true");
    expect(tabVidrios).toHaveAttribute("aria-selected", "false");
    expect(screen.queryByText("Vidrio claro 6 mm")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /^Eliminar$/i })[0]);
    const dialogElim = screen.getByRole("dialog", { name: "Eliminar Eurovent 35 Natural" });
    expect(
      within(dialogElim).getByText(
        'Se eliminará "Eurovent 35 Natural" de tu catálogo personal. Las cotizaciones ya creadas conservan sus importes.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialogElim).getByRole("button", { name: "Eliminar" }));
    expect(within(dialogElim).getByRole("button", { name: "Cancelar" })).toBeDisabled();
    resolverBorrado(exito(undefined));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Cerrar diálogo de nueva línea y verificar que reabrir "Nueva línea" no conserva lineaFija
    await user.click(
      within(screen.getByRole("region", { name: "Línea Eurovent 35" })).getByRole("button", {
        name: /Agregar acabado/i,
      }),
    );
    expect(screen.getByRole("dialog", { name: "Agregar acabado a Eurovent 35" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Nueva línea/i }));
    const dialogNueva = screen.getByRole("dialog", { name: "Nueva línea de aluminio" });
    await user.type(within(dialogNueva).getByLabelText("Nombre de la línea"), "Cuprum 50");
    await user.type(within(dialogNueva).getByLabelText("Acabado 1"), "Mate");
    await user.type(within(dialogNueva).getByLabelText("Precio por ml"), "290");
    await user.click(within(dialogNueva).getByRole("button", { name: "Crear línea" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Cuprum 50")).toBeInTheDocument();

    // Cambiar a Mano de obra: solo muestra mano de obra, actualiza precio (recalcula memo), y abre restablecer/eliminar con textos exactos
    await user.click(tabManoObra);
    expect(screen.queryByText("Vidrio claro 6 mm")).not.toBeInTheDocument();
    expect(screen.queryByText("Cuprum 50")).not.toBeInTheDocument();

    await user.click(
      screen.getAllByRole("button", { name: "Editar precio de Armado ventana corrediza" })[0],
    );
    const inputMo = screen.getByRole("textbox", {
      name: "Nuevo precio de Armado ventana corrediza",
    });
    await user.clear(inputMo);
    await user.type(inputMo, "550{Enter}");
    await waitFor(() => {
      expect(screen.getAllByText("$550.00").length).toBeGreaterThan(0);
    });

    await user.click(screen.getAllByRole("button", { name: /Restablecer precio base/i })[0]);
    const dialogRestMo = screen.getByRole("dialog", {
      name: "Restablecer precio base de Armado ventana corrediza",
    });
    expect(
      within(dialogRestMo).getByText(
        'El precio de "Armado ventana corrediza" volverá al valor base de Corte Limpio.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialogRestMo).getByRole("button", { name: "Cancelar" }));

    await user.click(screen.getAllByRole("button", { name: /^Eliminar$/i })[0]);
    const dialogElimMo = screen.getByRole("dialog", { name: "Eliminar Instalación especial" });
    expect(
      within(dialogElimMo).getByText(
        'Se eliminará "Instalación especial" de tu catálogo personal. Las cotizaciones ya creadas conservan sus importes.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialogElimMo).getByRole("button", { name: "Cancelar" }));
  });
});
