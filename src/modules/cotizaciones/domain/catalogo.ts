import type { MaterialCatalogo } from "./modelos";

export interface OpcionCatalogo {
  valor: string;
  etiqueta: string;
}

export interface OpcionesCatalogo {
  lineas: OpcionCatalogo[];
  acabadosPorLinea: Record<string, OpcionCatalogo[]>;
  vidrios: OpcionCatalogo[];
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function etiquetaDeClave(clave: string): string {
  return capitalizar(clave.replaceAll("_", " "));
}

function etiquetaLinea(material: MaterialCatalogo, acabado: string): string {
  const sinPrefijo = material.nombre.replace(/^perfil\s+/i, "");
  const sufijo = ` ${acabado.replaceAll("_", " ")}`;
  const base = sinPrefijo.toLowerCase().endsWith(sufijo)
    ? sinPrefijo.slice(0, -sufijo.length)
    : sinPrefijo;
  return capitalizar(base.trim());
}

function ordenar(opciones: OpcionCatalogo[]): OpcionCatalogo[] {
  return [...opciones].sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
}

export function construirOpcionesCatalogo(materiales: MaterialCatalogo[]): OpcionesCatalogo {
  const lineas = new Map<string, OpcionCatalogo>();
  const acabadosPorLinea: Record<string, OpcionCatalogo[]> = {};

  for (const material of materiales.filter((m) => m.categoria === "perfil")) {
    const separador = material.clave.lastIndexOf("_");
    if (separador <= 0) {
      continue;
    }
    const linea = material.clave.slice(0, separador);
    const acabado = material.clave.slice(separador + 1);
    if (!lineas.has(linea)) {
      lineas.set(linea, { valor: linea, etiqueta: etiquetaLinea(material, acabado) });
    }
    acabadosPorLinea[linea] = ordenar([
      ...(acabadosPorLinea[linea] ?? []),
      { valor: acabado, etiqueta: etiquetaDeClave(acabado) },
    ]);
  }

  const vidrios = materiales
    .filter((m) => m.categoria === "vidrio")
    .map((m) => ({ valor: m.clave, etiqueta: m.nombre }));

  return { lineas: ordenar([...lineas.values()]), acabadosPorLinea, vidrios: ordenar(vidrios) };
}

export function lineaSinAcabado(linea: string | null, acabado: string | null): string {
  if (!linea) {
    return "";
  }
  if (acabado && linea.endsWith(`_${acabado}`)) {
    return linea.slice(0, -(acabado.length + 1));
  }
  return linea;
}
