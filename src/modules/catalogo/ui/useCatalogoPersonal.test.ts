import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { CasosUsoCatalogo } from "../application/casosUso";
import type { CatalogoPersonal, MaterialPersonal } from "../domain/modelos";
import { useCatalogoPersonal } from "./useCatalogoPersonal";

const VIDRIO_1: MaterialPersonal = {
  clave: "mismo_id",
  nombre: "Vidrio claro 6 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 350,
  moneda: "MXN",
  origen: "base",
  activo: true,
};

const PERFIL_MISMA_CLAVE: MaterialPersonal = {
  clave: "mismo_id",
  nombre: "Línea 2 natural",
  categoria: "perfil",
  unidad: "ml",
  precioUnitario: 180,
  moneda: "MXN",
  origen: "ajustado",
  precioBase: 160,
  activo: false,
};

const VIDRIO_PROPIO: MaterialPersonal = {
  clave: "templado_10mm",
  nombre: "Templado 10 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 680,
  moneda: "MXN",
  origen: "propio",
  activo: true,
};

const CATALOGO_INICIAL: CatalogoPersonal = {
  materiales: [VIDRIO_1, PERFIL_MISMA_CLAVE, VIDRIO_PROPIO],
  limites: { propios: 1, maximoPropios: 200 },
};

function crearCasosMock(overrides?: Partial<CasosUsoCatalogo>): CasosUsoCatalogo {
  return {
    obtenerPersonal: vi.fn(async () => exito(CATALOGO_INICIAL)),
    crearVidrio: vi.fn(async (nombre) =>
      exito<MaterialPersonal>({
        clave: "nuevo_v",
        nombre,
        categoria: "vidrio",
        unidad: "m2",
        precioUnitario: 500,
        moneda: "MXN",
        origen: "propio",
        activo: true,
      }),
    ),
    crearPerfil: vi.fn(async () => exito(PERFIL_MISMA_CLAVE)),
    crearLinea: vi.fn(async () => exito([])),
    actualizarPrecio: vi.fn(async () =>
      exito<MaterialPersonal>({
        ...VIDRIO_1,
        precioUnitario: 420,
        origen: "ajustado",
        precioBase: 350,
      }),
    ),
    cambiarActivo: vi.fn(async (_cat, _clave, activo) =>
      exito<MaterialPersonal>({ ...VIDRIO_1, activo }),
    ),
    borrarMaterial: vi.fn(async () => exito(undefined)),
    renombrarPerfil: vi.fn(async () => exito(PERFIL_MISMA_CLAVE)),
    aplicarAjusteMasivo: vi.fn(async (categoria) =>
      exito({ categoria, porcentaje: 8, actualizados: 3 }),
    ),
    ...overrides,
  };
}

const originalLocation = window.location;

function instalarAssignMock(): ReturnType<typeof vi.fn> {
  const assign = vi.fn();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, origin: "https://app.ejemplo.com", assign },
  });
  return assign;
}

afterEach(() => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: originalLocation,
  });
});

describe("catalogo/ui/useCatalogoPersonal", () => {
  it("estadoInicial_GuardarPrecio_LimpiarErroresYReemplazoPorCategoriaYClave", async () => {
    const assign = instalarAssignMock();
    const casos = crearCasosMock({
      cambiarActivo: vi.fn(async () =>
        fallo({ codigo: "ERROR_INTERNO", mensaje: "Fallo temporal" }),
      ),
    });

    const { result } = renderHook(() => useCatalogoPersonal(CATALOGO_INICIAL, casos));
    expect(result.current.anuncio).toBe("");
    expect(result.current.mostrarAvisoInactivo).toBe(false);
    expect(result.current.erroresPorId).toEqual({});

    // Generar errores en 2 filas distintas
    await act(async () => {
      await result.current.cambiarActivo(VIDRIO_1, false);
      await result.current.cambiarActivo(PERFIL_MISMA_CLAVE, true);
    });
    expect(result.current.erroresPorId).toEqual({
      "vidrio:mismo_id": "Fallo temporal",
      "perfil:mismo_id": "Fallo temporal",
    });
    expect(result.current.anuncio).toBe("No se pudo actualizar Línea 2 natural: Fallo temporal");
    expect(assign).not.toHaveBeenCalled();

    // Guardar precio en VIDRIO_1 limpia SOLO su error y reemplaza SOLO vidrio (no perfil con misma clave)
    let errGuardar: string | null = "inicial";
    await act(async () => {
      errGuardar = await result.current.guardarPrecio(VIDRIO_1, "420");
    });
    expect(errGuardar).toBeNull();
    expect(result.current.erroresPorId).toEqual({
      "perfil:mismo_id": "Fallo temporal",
    });
    expect(result.current.catalogo.materiales[0]?.precioUnitario).toBe(420);
    expect(result.current.catalogo.materiales[1]?.precioUnitario).toBe(180);
    expect(result.current.anuncio).toBe("Precio actualizado para Vidrio claro 6 mm.");

    // Limpiar una fila sin error conserva la misma referencia de erroresPorId
    const refErroresAntes = result.current.erroresPorId;
    await act(async () => {
      await result.current.guardarPrecio(VIDRIO_1, "420");
    });
    expect(result.current.erroresPorId).toBe(refErroresAntes);
  });

  it("cambiarActivo_AplicaOptimistaActivaDesactivaYRedirige401", async () => {
    const assign = instalarAssignMock();
    let resolver!: (v: ReturnType<typeof exito<MaterialPersonal>>) => void;
    const pendiente = new Promise<ReturnType<typeof exito<MaterialPersonal>>>((r) => {
      resolver = r;
    });

    const casos = crearCasosMock({
      cambiarActivo: vi
        .fn()
        .mockImplementationOnce(() => pendiente)
        .mockResolvedValueOnce(exito<MaterialPersonal>({ ...VIDRIO_1, activo: false }))
        .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Expiró" })),
    });

    const { result } = renderHook(() => useCatalogoPersonal(CATALOGO_INICIAL, casos));

    // Activar PERFIL_MISMA_CLAVE (estaba inactivo): optimista preserva todos los campos y NO muestra aviso de inactivo
    let promesa!: Promise<void>;
    act(() => {
      promesa = result.current.cambiarActivo(PERFIL_MISMA_CLAVE, true);
    });
    expect(result.current.catalogo.materiales[1]).toEqual({ ...PERFIL_MISMA_CLAVE, activo: true });
    expect(result.current.guardandoId).toBe("perfil:mismo_id");

    await act(async () => {
      resolver(exito<MaterialPersonal>({ ...PERFIL_MISMA_CLAVE, activo: true }));
      await promesa;
    });
    expect(result.current.mostrarAvisoInactivo).toBe(false);
    expect(result.current.anuncio).toBe("Línea 2 natural activado.");

    // Desactivar VIDRIO_1: muestra aviso de inactivo y anuncio de desactivado
    await act(async () => {
      await result.current.cambiarActivo(VIDRIO_1, false);
    });
    expect(result.current.mostrarAvisoInactivo).toBe(true);
    expect(result.current.anuncio).toBe("Vidrio claro 6 mm desactivado.");

    // 401 redirige a /sesion-cerrada sin agregar error en fila
    await act(async () => {
      await result.current.cambiarActivo(VIDRIO_1, true);
    });
    expect(assign).toHaveBeenCalledWith("https://app.ejemplo.com/sesion-cerrada");
    expect(result.current.erroresPorId).toEqual({});
  });

  it("crearVidrio_CrearLinea_BorrarYAjusteMasivo_ActualizanLimitesAnunciosY401", async () => {
    const assign = instalarAssignMock();
    const nuevoPerfil: MaterialPersonal = {
      clave: "euro_nat",
      nombre: "Euro Natural",
      categoria: "perfil",
      unidad: "ml",
      precioUnitario: 310,
      moneda: "MXN",
      origen: "propio",
      activo: true,
      linea: "Euro",
      acabado: "Natural",
    };

    const casos = crearCasosMock({
      actualizarPrecio: vi.fn(async () =>
        fallo({ codigo: "NO_AUTENTICADO", mensaje: "Sesión expirada" }),
      ),
      crearVidrio: vi
        .fn()
        .mockResolvedValueOnce(
          exito<MaterialPersonal>({
            clave: "v_nuevo",
            nombre: "Laminado 8mm",
            categoria: "vidrio",
            unidad: "m2",
            precioUnitario: 750,
            moneda: "MXN",
            origen: "propio",
            activo: true,
          }),
        )
        .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "Sin sesión" })),
      crearLinea: vi
        .fn()
        .mockResolvedValueOnce(fallo({ codigo: "PARAMETROS_INVALIDOS", mensaje: "Línea vacía" }))
        .mockResolvedValueOnce(
          exito([
            { acabado: "Mal", precioTexto: "0", ok: false, mensajeError: "Inválido" },
            { acabado: "SinMat", precioTexto: "100", ok: true },
            { acabado: "NoOkConMat", precioTexto: "100", ok: false, material: nuevoPerfil },
          ]),
        )
        .mockResolvedValueOnce(
          exito([
            { acabado: "Natural", precioTexto: "310", ok: true, material: nuevoPerfil },
            { acabado: "Negro", precioTexto: "340", ok: false, mensajeError: "Duplicado" },
          ]),
        ),
      borrarMaterial: vi
        .fn()
        .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "No auth" }))
        .mockResolvedValueOnce(exito(undefined))
        .mockResolvedValueOnce(exito(undefined)),
      obtenerPersonal: vi
        .fn()
        .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "No auth recarga" }))
        .mockResolvedValueOnce(exito(CATALOGO_INICIAL)),
      aplicarAjusteMasivo: vi
        .fn()
        .mockResolvedValueOnce(fallo({ codigo: "NO_AUTENTICADO", mensaje: "No auth ajuste" }))
        .mockResolvedValueOnce(exito({ categoria: "vidrio" as const, porcentaje: 5, actualizados: 4 })),
    });

    const { result } = renderHook(() => useCatalogoPersonal(CATALOGO_INICIAL, casos));

    // guardarPrecio 401 -> redirige y devuelve null
    let errPrecio: string | null = "x";
    await act(async () => {
      errPrecio = await result.current.guardarPrecio(VIDRIO_1, "400");
    });
    expect(errPrecio).toBeNull();
    expect(assign).toHaveBeenCalledTimes(1);

    // crearVidrio éxito -> propios 1 -> 2, maximoPropios se conserva en 200
    await act(async () => {
      await result.current.crearVidrio("Laminado 8mm", "750");
    });
    expect(result.current.catalogo.limites).toEqual({ propios: 2, maximoPropios: 200 });
    expect(result.current.anuncio).toBe("Vidrio Laminado 8mm creado.");

    // crearVidrio 401 -> redirige
    await act(async () => {
      await result.current.crearVidrio("Otro", "500");
    });
    expect(assign).toHaveBeenCalledTimes(2);

    // crearLinea error top-level -> no cambia catálogo ni anuncio
    const catAntes = result.current.catalogo;
    await act(async () => {
      const r = await result.current.crearLinea("", []);
      expect(r.ok).toBe(false);
    });
    expect(result.current.catalogo).toBe(catAntes);
    expect(result.current.anuncio).toBe("Vidrio Laminado 8mm creado.");

    // crearLinea sin resultados válidos (ok&&material falso en todos) -> no cambia catálogo ni anuncio
    await act(async () => {
      await result.current.crearLinea("Euro", [{ acabado: "Mal", precioTexto: "0" }]);
    });
    expect(result.current.catalogo).toBe(catAntes);
    expect(result.current.anuncio).toBe("Vidrio Laminado 8mm creado.");

    // crearLinea con 1 éxito -> propios 2 -> 3 y anuncio
    await act(async () => {
      await result.current.crearLinea("Euro", [{ acabado: "Natural", precioTexto: "310" }]);
    });
    expect(result.current.catalogo.limites).toEqual({ propios: 3, maximoPropios: 200 });
    expect(result.current.anuncio).toBe("Se crearon 1 acabados en Euro.");

    // borrarMaterial 401 -> redirige y devuelve null
    let errBorrar: string | null = "x";
    await act(async () => {
      errBorrar = await result.current.borrarMaterial(VIDRIO_PROPIO);
    });
    expect(errBorrar).toBeNull();
    expect(assign).toHaveBeenCalledTimes(3);

    // borrarMaterial propio (recarga falla con 401 -> redirige pero anuncia eliminación)
    await act(async () => {
      await result.current.borrarMaterial(VIDRIO_PROPIO);
    });
    expect(assign).toHaveBeenCalledTimes(4);
    expect(result.current.anuncio).toBe("Templado 10 mm eliminado de tu catálogo.");

    // borrarMaterial ajustado -> anuncia restablecimiento
    await act(async () => {
      await result.current.borrarMaterial(PERFIL_MISMA_CLAVE);
    });
    expect(result.current.anuncio).toBe("Precio base restablecido para Línea 2 natural.");

    // aplicarAjusteMasivo 401 -> redirige
    await act(async () => {
      await result.current.aplicarAjusteMasivo("vidrio", "5", "uuid-1");
    });
    expect(assign).toHaveBeenCalledTimes(5);
  });

  it("actualizaCallbacksCuandoCambiaLaInstanciaDeCasosUso", async () => {
    const casos1 = crearCasosMock();
    const casos2 = crearCasosMock();

    const { result, rerender } = renderHook(
      ({ casos }) => useCatalogoPersonal(CATALOGO_INICIAL, casos),
      { initialProps: { casos: casos1 } },
    );

    rerender({ casos: casos2 });

    await act(async () => {
      await result.current.guardarPrecio(VIDRIO_1, "400");
      await result.current.cambiarActivo(VIDRIO_1, false);
      await result.current.crearVidrio("Nuevo", "500");
      await result.current.crearLinea("L", [{ acabado: "A", precioTexto: "100" }]);
      await result.current.borrarMaterial(VIDRIO_PROPIO);
      await result.current.aplicarAjusteMasivo("vidrio", "5", "uuid-1");
    });

    expect(casos1.actualizarPrecio).not.toHaveBeenCalled();
    expect(casos1.cambiarActivo).not.toHaveBeenCalled();
    expect(casos1.crearVidrio).not.toHaveBeenCalled();
    expect(casos1.crearLinea).not.toHaveBeenCalled();
    expect(casos1.borrarMaterial).not.toHaveBeenCalled();
    expect(casos1.aplicarAjusteMasivo).not.toHaveBeenCalled();
    expect(casos1.obtenerPersonal).not.toHaveBeenCalled();

    expect(casos2.actualizarPrecio).toHaveBeenCalledTimes(1);
    expect(casos2.cambiarActivo).toHaveBeenCalledTimes(1);
    expect(casos2.crearVidrio).toHaveBeenCalledTimes(1);
    expect(casos2.crearLinea).toHaveBeenCalledTimes(1);
    expect(casos2.borrarMaterial).toHaveBeenCalledTimes(1);
    expect(casos2.aplicarAjusteMasivo).toHaveBeenCalledTimes(1);
    expect(casos2.obtenerPersonal).toHaveBeenCalledTimes(2);
  });
});
