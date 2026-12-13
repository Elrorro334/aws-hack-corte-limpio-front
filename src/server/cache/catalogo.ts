import "server-only";
import {
  llamarBackend,
  type CatalogoBackendDto,
  type RespuestaBackend,
} from "../api/clienteBackend";
import type { SesionUsuario } from "../auth/sesion";

export const TTL_CATALOGO_MS = 5 * 60 * 1000;

interface EntradaCache {
  datos: CatalogoBackendDto;
  expiraEn: number;
}

let entradaActual: EntradaCache | null = null;

export function limpiarCacheCatalogo(): void {
  entradaActual = null;
}

export async function obtenerCatalogoCacheado(
  sesion: SesionUsuario,
  ahora = Date.now(),
): Promise<RespuestaBackend<CatalogoBackendDto>> {
  if (entradaActual && entradaActual.expiraEn > ahora) {
    return { status: 200, datos: entradaActual.datos };
  }

  const respuesta = await llamarBackend<CatalogoBackendDto>({
    ruta: "/v1/catalogo",
    metodo: "GET",
    sesion,
  });

  if (respuesta.status === 200 && "materiales" in respuesta.datos) {
    entradaActual = {
      datos: respuesta.datos,
      expiraEn: ahora + TTL_CATALOGO_MS,
    };
  }

  return respuesta;
}
