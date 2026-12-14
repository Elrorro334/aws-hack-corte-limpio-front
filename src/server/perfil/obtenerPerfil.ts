import "server-only";
import { redirect } from "next/navigation";
import { llamarBackendConRenovacion } from "../api/respuestaBff";
import { resolverSesionServidor } from "../cotizaciones/sesionServidor";

export interface PerfilTallerBackendDto {
  readonly nombreTaller: string;
  readonly telefono?: string;
  readonly correo?: string;
  readonly ciudad?: string;
  readonly vigenciaDias: number;
  readonly condiciones?: string;
  readonly plantillaMensaje: string;
  readonly actualizadoEn: string;
}

export async function obtenerPerfilServidor(): Promise<PerfilTallerBackendDto | null> {
  const sesion = await resolverSesionServidor();
  const { resultado } = await llamarBackendConRenovacion<PerfilTallerBackendDto>({
    ruta: "/v1/perfil",
    metodo: "GET",
    sesion,
  });

  if (resultado.status === 401) {
    redirect("/sesion-cerrada");
  }

  if (resultado.status === 404) {
    return null;
  }

  if (resultado.status !== 200) {
    throw new Error("No fue posible cargar los datos del taller.");
  }

  return resultado.datos as PerfilTallerBackendDto;
}
