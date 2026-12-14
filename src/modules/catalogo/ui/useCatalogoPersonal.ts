"use client";

import { useCallback, useState } from "react";
import type { Result } from "@/shared/core/result";
import type { AcabadoBorradorLinea, CasosUsoCatalogo } from "../application/casosUso";
import type {
  AjusteMasivoResultado,
  CatalogoPersonal,
  CategoriaCatalogo,
  MaterialPersonal,
  ResultadoAcabadoCreado,
} from "../domain/modelos";

function claveFila(material: Pick<MaterialPersonal, "categoria" | "clave">): string {
  return `${material.categoria}:${material.clave}`;
}

function redirigirSiNoAutenticado(codigo: string): boolean {
  if (codigo === "NO_AUTENTICADO") {
    window.location.assign(new URL("/sesion-cerrada", window.location.origin).toString());
    return true;
  }
  return false;
}

export function useCatalogoPersonal(
  inicial: CatalogoPersonal,
  casosUso: CasosUsoCatalogo,
) {
  const [catalogo, setCatalogo] = useState<CatalogoPersonal>(inicial);
  const [guardandoId, setGuardandoId] = useState<string | null>(null);
  const [erroresPorId, setErroresPorId] = useState<Record<string, string>>({});
  const [anuncio, setAnuncio] = useState("");
  const [mostrarAvisoInactivo, setMostrarAvisoInactivo] = useState(false);

  const recargar = useCallback(async () => {
    const res = await casosUso.obtenerPersonal();
    if (!res.ok) {
      redirigirSiNoAutenticado(res.error.codigo);
      return false;
    }
    setCatalogo(res.valor);
    return true;
  }, [casosUso]);

  const reemplazarMaterial = useCallback((actualizado: MaterialPersonal) => {
    setCatalogo((prev) => ({
      ...prev,
      materiales: prev.materiales.map((m) =>
        m.categoria === actualizado.categoria && m.clave === actualizado.clave ? actualizado : m,
      ),
    }));
  }, []);

  const limpiarErrorFila = useCallback((id: string) => {
    setErroresPorId((prev) => {
      if (!(id in prev)) {
        return prev;
      }
      const copia = { ...prev };
      delete copia[id];
      return copia;
    });
  }, []);

  const guardarPrecio = useCallback(
    async (material: MaterialPersonal, precioTexto: string): Promise<string | null> => {
      const id = claveFila(material);
      setGuardandoId(id);
      limpiarErrorFila(id);
      const res = await casosUso.actualizarPrecio(material.categoria, material.clave, precioTexto);
      setGuardandoId(null);
      if (!res.ok) {
        if (redirigirSiNoAutenticado(res.error.codigo)) {
          return null;
        }
        return res.error.mensaje;
      }
      reemplazarMaterial(res.valor);
      setAnuncio(`Precio actualizado para ${res.valor.nombre}.`);
      return null;
    },
    [casosUso, limpiarErrorFila, reemplazarMaterial],
  );

  const cambiarActivo = useCallback(
    async (material: MaterialPersonal, activo: boolean) => {
      const id = claveFila(material);
      limpiarErrorFila(id);
      // Actualización optimista solo para el interruptor Activo (NFR-006-06)
      reemplazarMaterial({ ...material, activo });
      setGuardandoId(id);
      const res = await casosUso.cambiarActivo(material.categoria, material.clave, activo);
      setGuardandoId(null);

      if (!res.ok) {
        if (redirigirSiNoAutenticado(res.error.codigo)) {
          return;
        }
        reemplazarMaterial(material);
        setErroresPorId((prev) => ({ ...prev, [id]: res.error.mensaje }));
        setAnuncio(`No se pudo actualizar ${material.nombre}: ${res.error.mensaje}`);
        return;
      }

      reemplazarMaterial(res.valor);
      if (!activo) {
        setMostrarAvisoInactivo(true);
      }
      setAnuncio(
        activo ? `${res.valor.nombre} activado.` : `${res.valor.nombre} desactivado.`,
      );
    },
    [casosUso, limpiarErrorFila, reemplazarMaterial],
  );

  const crearVidrio = useCallback(
    async (nombre: string, precioTexto: string): Promise<Result<MaterialPersonal>> => {
      const res = await casosUso.crearVidrio(nombre, precioTexto);
      if (!res.ok) {
        redirigirSiNoAutenticado(res.error.codigo);
        return res;
      }
      setCatalogo((prev) => ({
        materiales: [...prev.materiales, res.valor],
        limites: { ...prev.limites, propios: prev.limites.propios + 1 },
      }));
      setAnuncio(`Vidrio ${res.valor.nombre} creado.`);
      return res;
    },
    [casosUso],
  );

  const crearLinea = useCallback(
    async (
      linea: string,
      acabados: readonly AcabadoBorradorLinea[],
    ): Promise<Result<ResultadoAcabadoCreado[]>> => {
      const res = await casosUso.crearLinea(linea, acabados);
      if (!res.ok) {
        return res;
      }
      const nuevos = res.valor
        .filter((r): r is ResultadoAcabadoCreado & { material: MaterialPersonal } =>
          Boolean(r.ok && r.material),
        )
        .map((r) => r.material);

      if (nuevos.length > 0) {
        setCatalogo((prev) => ({
          materiales: [...prev.materiales, ...nuevos],
          limites: { ...prev.limites, propios: prev.limites.propios + nuevos.length },
        }));
        setAnuncio(`Se crearon ${nuevos.length} acabados en ${linea}.`);
      }
      return res;
    },
    [casosUso],
  );

  const borrarMaterial = useCallback(
    async (material: MaterialPersonal): Promise<string | null> => {
      const id = claveFila(material);
      setGuardandoId(id);
      const res = await casosUso.borrarMaterial(material.categoria, material.clave);
      setGuardandoId(null);
      if (!res.ok) {
        if (redirigirSiNoAutenticado(res.error.codigo)) {
          return null;
        }
        return res.error.mensaje;
      }
      await recargar();
      setAnuncio(
        material.origen === "propio"
          ? `${material.nombre} eliminado de tu catálogo.`
          : `Precio base restablecido para ${material.nombre}.`,
      );
      return null;
    },
    [casosUso, recargar],
  );

  const renombrar = useCallback(
    async (
      materiales: readonly MaterialPersonal[],
      campo: "linea" | "acabado",
      texto: string,
    ): Promise<string | null> => {
      let error: string | null = null;
      let cambiados = 0;
      for (const material of materiales) {
        const res = await casosUso.renombrarPerfil(material.clave, campo, texto);
        if (!res.ok) {
          if (redirigirSiNoAutenticado(res.error.codigo)) {
            return null;
          }
          error = res.error.mensaje;
          break;
        }
        cambiados++;
      }
      if (cambiados > 0) {
        await recargar();
        setAnuncio(`Nombre actualizado a ${texto.trim()}.`);
      }
      return error;
    },
    [casosUso, recargar],
  );

  const aplicarAjusteMasivo = useCallback(
    async (
      categoria: CategoriaCatalogo,
      porcentajeTexto: string,
      idempotencyKey: string,
    ): Promise<Result<AjusteMasivoResultado>> => {
      const res = await casosUso.aplicarAjusteMasivo(categoria, porcentajeTexto, idempotencyKey);
      if (!res.ok) {
        redirigirSiNoAutenticado(res.error.codigo);
        return res;
      }
      await recargar();
      setAnuncio(`Se actualizaron ${res.valor.actualizados} materiales`);
      return res;
    },
    [casosUso, recargar],
  );

  return {
    catalogo,
    guardandoId,
    erroresPorId,
    anuncio,
    mostrarAvisoInactivo,
    guardarPrecio,
    cambiarActivo,
    crearVidrio,
    crearLinea,
    borrarMaterial,
    renombrar,
    aplicarAjusteMasivo,
  };
}
