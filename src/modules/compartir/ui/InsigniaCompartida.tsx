"use client";

import { Insignia } from "@/shared/ui";
import { textoVigencia } from "../domain/reglas";

export interface InsigniaCompartidaProps {
  expiraEn: string;
}

export function InsigniaCompartida({ expiraEn }: Readonly<InsigniaCompartidaProps>) {
  return <Insignia tono="exito" texto={`Compartida · vence ${textoVigencia(expiraEn)}`} />;
}
