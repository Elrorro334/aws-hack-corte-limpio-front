import type { Metadata } from "next";
import { connection } from "next/server";
import { PantallaCatalogo } from "@/modules/catalogo";
import { obtenerCatalogoPersonal } from "@/server/catalogo/obtenerCatalogoPersonal";

export const metadata: Metadata = {
  title: "Mi catálogo — Corte Limpio",
};

export default async function CatalogoPage() {
  await connection();
  const resultado = await obtenerCatalogoPersonal();

  return (
    <PantallaCatalogo
      disponible={resultado.disponible}
      catalogoInicial={resultado.disponible ? resultado.catalogo : undefined}
    />
  );
}
