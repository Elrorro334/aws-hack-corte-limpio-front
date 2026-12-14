import "server-only";
import { redirect } from "next/navigation";
import { llamarBackendConRenovacion } from "../api/respuestaBff";
import { resolverSesionServidor } from "../cotizaciones/sesionServidor";

export interface MaterialPersonalBackendDto {
  clave: string;
  nombre: string;
  categoria: "vidrio" | "perfil" | "mano_obra";
  unidad: "m2" | "ml" | "pieza";
  precioUnitario: number;
  moneda: "MXN";
  origen: "base" | "ajustado" | "propio";
  activo: boolean;
  precioBase?: number;
  linea?: string;
  acabado?: string;
  actualizadoEn?: string;
}

export interface CatalogoPersonalBackendDto {
  materiales: MaterialPersonalBackendDto[];
  limites: {
    propios: number;
    maximoPropios: number;
  };
}

export type ResultadoCatalogoPersonalServidor =
  | { readonly disponible: true; readonly catalogo: CatalogoPersonalBackendDto }
  | { readonly disponible: false };

export async function obtenerCatalogoPersonal(): Promise<ResultadoCatalogoPersonalServidor> {
  const sesion = await resolverSesionServidor();
  const { resultado } = await llamarBackendConRenovacion<CatalogoPersonalBackendDto>({
    ruta: "/v1/catalogo/personal",
    metodo: "GET",
    sesion,
  });

  if (resultado.status === 401) {
    redirect("/sesion-cerrada");
  }

  if (resultado.status === 404) {
    return { disponible: false };
  }

  if (resultado.status !== 200) {
    throw new Error("No fue posible cargar tu catálogo personal.");
  }

  return {
    disponible: true,
    catalogo: resultado.datos as CatalogoPersonalBackendDto,
  };
}
