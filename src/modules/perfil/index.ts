"use client";

import { createElement } from "react";
import { crearCasosUsoPerfil } from "./application/casosUso";
import type { PerfilTaller } from "./domain/modelos";
import { HttpPerfilGateway } from "./infrastructure/HttpPerfilGateway";
import { FormularioPerfil } from "./ui/FormularioPerfil";

export const casosUsoPerfil = crearCasosUsoPerfil(new HttpPerfilGateway());

export function PantallaPerfil({
  perfilInicial,
  volver,
}: Readonly<{
  perfilInicial: PerfilTaller | null;
  volver?: string | null;
}>) {
  return createElement(FormularioPerfil, {
    perfilInicial,
    volver,
    casosUso: casosUsoPerfil,
  });
}

export type { CasosUsoPerfil } from "./application/casosUso";
export type { PerfilTaller, PerfilTallerEntrada } from "./domain/modelos";
export {
  MARCADORES_PERFIL,
  PLANTILLA_MENSAJE_DEFECTO,
  VIGENCIA_DIAS_DEFECTO,
  agregarParametroCompartir,
  construirVistaPreviaPlantilla,
  normalizarTelefonoTaller,
  sanitizarVolverCotizacion,
  validarPerfilEntrada,
  validarPlantillaPerfil,
} from "./domain/reglas";
