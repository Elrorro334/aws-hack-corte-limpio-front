import "server-only";
import { redirect } from "next/navigation";
import type {
  ListaCotizacionesBackendDto,
  ResultadoBusquedaBackendDto,
} from "../api/clienteBackend";
import { llamarBackendConRenovacion } from "../api/respuestaBff";
import { resolverSesionServidor } from "./sesionServidor";

export interface OpcionesListaInicial {
  archivadas: boolean;
  estado?: "todas" | "completas" | "por_completar";
  desde?: string;
  hasta?: string;
}

export interface ResultadoListaInicial extends ListaCotizacionesBackendDto {
  revisionCompleta?: boolean;
}

export async function obtenerListaInicial(
  opciones: OpcionesListaInicial,
): Promise<ResultadoListaInicial> {
  const sesion = await resolverSesionServidor();
  const hayFiltros = Boolean(
    (opciones.estado && opciones.estado !== "todas") || opciones.desde || opciones.hasta,
  );

  if (hayFiltros) {
    const { resultado } = await llamarBackendConRenovacion<ResultadoBusquedaBackendDto>({
      ruta: "/v1/cotizaciones/busquedas",
      metodo: "POST",
      sesion,
      cuerpo: {
        archivadas: opciones.archivadas,
        limite: 20,
        ...(opciones.estado && opciones.estado !== "todas" ? { estado: opciones.estado } : {}),
        ...(opciones.desde ? { desde: opciones.desde } : {}),
        ...(opciones.hasta ? { hasta: opciones.hasta } : {}),
      },
    });

    if (resultado.status === 401) {
      redirect("/sesion-cerrada");
    }

    if (resultado.status !== 200) {
      throw new Error("No fue posible cargar las cotizaciones.");
    }

    return resultado.datos as ResultadoBusquedaBackendDto;
  }

  const ruta = `/v1/cotizaciones?limite=20&archivadas=${opciones.archivadas ? "true" : "false"}`;
  const { resultado } = await llamarBackendConRenovacion<ListaCotizacionesBackendDto>({
    ruta,
    metodo: "GET",
    sesion,
  });

  if (resultado.status === 401) {
    redirect("/sesion-cerrada");
  }

  if (resultado.status !== 200) {
    throw new Error("No fue posible cargar las cotizaciones.");
  }

  return resultado.datos as ListaCotizacionesBackendDto;
}
