"use client";

import { Fragment, createElement } from "react";
import { crearCasosUsoPerfil } from "./application/casosUso";
import type { PerfilTaller } from "./domain/modelos";
import { HttpPerfilGateway } from "./infrastructure/HttpPerfilGateway";
import { HttpSegundoFactorGateway } from "./infrastructure/HttpSegundoFactorGateway";
import { FormularioPerfil } from "./ui/FormularioPerfil";
import { SeccionSegundoFactor } from "./ui/SeccionSegundoFactor";

export const casosUsoPerfil = crearCasosUsoPerfil(new HttpPerfilGateway());

const segundoFactorGateway = new HttpSegundoFactorGateway();

export function PantallaPerfil({
  perfilInicial,
  volver,
}: Readonly<{
  perfilInicial: PerfilTaller | null;
  volver?: string | null;
}>) {
  return createElement(
    Fragment,
    null,
    createElement(FormularioPerfil, { perfilInicial, volver, casosUso: casosUsoPerfil }),
    createElement(
      "div",
      { className: "mt-6" },
      createElement(SeccionSegundoFactor, { gateway: segundoFactorGateway }),
    ),
  );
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
