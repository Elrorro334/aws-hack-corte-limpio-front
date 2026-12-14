export const NOMBRE_COOKIE_SESION_SEGURA = "__Host-corte-limpio-sesion";
export const NOMBRE_COOKIE_SESION_LOCAL = "corte-limpio-sesion";
export const NOMBRE_COOKIE_PKCE_SEGURA = "__Host-corte-limpio-pkce";
export const NOMBRE_COOKIE_PKCE_LOCAL = "corte-limpio-pkce";
export const NOMBRE_COOKIE_LOGOUT = "corte-limpio-logout";

export function esRutaPrivada(pathname: string): boolean {
  return (
    pathname === "/cotizar" ||
    pathname.startsWith("/cotizar/") ||
    pathname.startsWith("/cotizaciones") ||
    pathname === "/perfil" ||
    pathname.startsWith("/perfil/") ||
    pathname === "/catalogo" ||
    pathname.startsWith("/catalogo/")
  );
}
