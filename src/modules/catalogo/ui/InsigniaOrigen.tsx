import type { OrigenMaterial } from "../domain/modelos";

export interface InsigniaOrigenProps {
  origen: OrigenMaterial;
}

const ESTILOS: Record<OrigenMaterial, { texto: string; clase: string }> = {
  base: {
    texto: "Base",
    clase: "border-borde bg-fondo text-texto-secundario",
  },
  ajustado: {
    texto: "Ajustado",
    clase: "border-marca-azul/30 bg-marca-azul-suave text-marca-azul",
  },
  propio: {
    texto: "Propio",
    clase: "border-exito/30 bg-exito/10 text-exito",
  },
};

export function InsigniaOrigen({ origen }: Readonly<InsigniaOrigenProps>) {
  const { texto, clase } = ESTILOS[origen];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${clase}`}
    >
      {texto}
    </span>
  );
}
