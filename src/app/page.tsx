import type { Metadata } from "next";
import { Portada } from "@/modules/portada";

export const metadata: Metadata = {
  title: "Corte Limpio — Cotizaciones para talleres de aluminio y vidrio",
  description: "Cotiza ventanas, puertas y canceles con los precios de tu taller. Revisa cada detalle y comparte la cotización con tu cliente.",
};

export default function HomePage() {
  return <Portada />;
}
