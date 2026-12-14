import "server-only";
import { redirect } from "next/navigation";
import type { ResumenCotizacionesBackendDto } from "../api/clienteBackend";
import { llamarBackendConRenovacion } from "../api/respuestaBff";
import { resolverSesionServidor } from "./sesionServidor";

export async function obtenerResumen(): Promise<ResumenCotizacionesBackendDto> {
  const sesion = await resolverSesionServidor();

  const { resultado } = await llamarBackendConRenovacion<ResumenCotizacionesBackendDto>({
    ruta: "/v1/cotizaciones/resumen",
    metodo: "GET",
    sesion,
  });

  if (resultado.status === 401) {
    redirect("/sesion-cerrada");
  }

  if (resultado.status !== 200) {
    throw new Error("No fue posible cargar el resumen de cotizaciones.");
  }

  return resultado.datos as ResumenCotizacionesBackendDto;
}
