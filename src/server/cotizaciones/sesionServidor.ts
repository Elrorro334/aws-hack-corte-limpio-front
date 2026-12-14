import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { obtenerConfigAuth } from "@/shared/infrastructure/config";
import { renovarTokensCognito } from "../auth/cognito";
import { descifrarValor } from "../auth/cookies";
import type { SesionUsuario } from "../auth/sesion";
import {
  NOMBRE_COOKIE_LOGOUT,
  NOMBRE_COOKIE_SESION_LOCAL,
  NOMBRE_COOKIE_SESION_SEGURA,
} from "../seguridad/cookiesConstantes";

export async function resolverSesionServidor(): Promise<SesionUsuario> {
  const authConfig = obtenerConfigAuth();
  const almacen = await cookies();
  const cookieRaw =
    almacen.get(NOMBRE_COOKIE_SESION_SEGURA)?.value ??
    almacen.get(NOMBRE_COOKIE_SESION_LOCAL)?.value;

  if (cookieRaw) {
    const sesion = descifrarValor<SesionUsuario>(cookieRaw, authConfig.sessionSecret);
    if (!sesion?.accessToken) {
      redirect("/sesion-cerrada");
    }

    if (sesion.modo === "cognito" && sesion.expiresAt <= Date.now()) {
      if (!sesion.refreshToken || authConfig.modo !== "cognito") {
        redirect("/sesion-cerrada");
      }
      const nuevos = await renovarTokensCognito(authConfig, sesion.refreshToken);
      if (!nuevos) {
        redirect("/sesion-cerrada");
      }
      return {
        accessToken: nuevos.accessToken,
        refreshToken: nuevos.refreshToken,
        expiresAt: Date.now() + nuevos.expiresIn * 1000,
        modo: "cognito",
      };
    }

    return sesion;
  }

  if (authConfig.modo === "local" && almacen.get(NOMBRE_COOKIE_LOGOUT)?.value !== "1") {
    return {
      accessToken: "dev-local-token",
      expiresAt: Date.now() + 3_600_000,
      modo: "local",
    };
  }

  redirect("/sesion-cerrada");
}
