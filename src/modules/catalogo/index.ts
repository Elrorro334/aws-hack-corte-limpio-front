"use client";

import { createElement } from "react";
import { crearCasosUsoCatalogo } from "./application/casosUso";
import type { CatalogoPersonal } from "./domain/modelos";
import { HttpCatalogoGateway } from "./infrastructure/HttpCatalogoGateway";
import { PaginaCatalogo } from "./ui/PaginaCatalogo";

export const casosUsoCatalogo = crearCasosUsoCatalogo(new HttpCatalogoGateway());

export function PantallaCatalogo({
  disponible,
  catalogoInicial,
}: Readonly<{
  disponible: boolean;
  catalogoInicial?: CatalogoPersonal;
}>) {
  return createElement(PaginaCatalogo, {
    disponible,
    catalogoInicial,
    casosUso: casosUsoCatalogo,
  });
}

export { crearCasosUsoCatalogo } from "./application/casosUso";
export type { CasosUsoCatalogo } from "./application/casosUso";
export type { CatalogoPersonal, MaterialPersonal } from "./domain/modelos";
export { PaginaCatalogo } from "./ui/PaginaCatalogo";
