/* eslint-disable security/detect-non-literal-fs-filename */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_SRC = path.resolve(process.cwd(), "src");
const REGEX_HEX = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const REGEX_PALETA_GENERICA =
  /\b(?:bg|text|border|ring|ring-offset|from|to|via|fill|stroke|outline|divide|placeholder|decoration|accent|caret)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g;

function recolectarArchivosCodigo(directorio: string): string[] {
  const resultado: string[] = [];
  for (const entrada of readdirSync(directorio)) {
    const ruta = path.join(directorio, entrada);
    const info = statSync(ruta);
    if (info.isDirectory()) {
      resultado.push(...recolectarArchivosCodigo(ruta));
    } else if (
      /\.(ts|tsx|css)$/.test(entrada) &&
      !/\.test\.(ts|tsx)$/.test(entrada)
    ) {
      resultado.push(ruta);
    }
  }
  return resultado;
}

describe("Paleta de marca (NFR-004-14, CA-004-17)", () => {
  it("globals.css define exactamente los tokens de marca y elimina --color-acento", () => {
    const css = readFileSync(path.join(RAIZ_SRC, "app", "globals.css"), "utf8");

    expect(css).toContain("--color-marca-marino: #111e2f;");
    expect(css).toContain("--color-marca-azul: #0154d6;");
    expect(css).toContain("--color-marca-azul-oscuro: #0644a4;");
    expect(css).toContain("--color-marca-azul-suave: #ebf1fc;");
    expect(css).toContain("--color-fondo: #f8f8f9;");
    expect(css).toContain("--color-superficie: #ffffff;");
    expect(css).toContain("--color-borde: #dbdde0;");
    expect(css).toContain("--color-texto: #111e2f;");
    expect(css).toContain("--color-texto-secundario: #646d78;");
    expect(css).toContain("--color-exito:");
    expect(css).toContain("--color-alerta:");
    expect(css).toContain("--color-peligro:");
    expect(css).not.toContain("--color-acento");
  });

  it("ningún archivo de código en src/ fuera de globals.css usa hexadecimales ni clases de paleta genérica", () => {
    const archivos = recolectarArchivosCodigo(RAIZ_SRC);
    const hallazgos: string[] = [];

    for (const archivo of archivos) {
      const relativo = path.relative(RAIZ_SRC, archivo).replaceAll("\\", "/");
      const contenido = readFileSync(archivo, "utf8");

      if (relativo !== "app/globals.css") {
        const hexes = contenido.match(REGEX_HEX);
        if (hexes) {
          hallazgos.push(`${relativo}: hex ${hexes.join(", ")}`);
        }
      }

      const genericas = contenido.match(REGEX_PALETA_GENERICA);
      if (genericas) {
        hallazgos.push(`${relativo}: clases ${genericas.join(", ")}`);
      }
    }

    expect(hallazgos).toEqual([]);
  });
});
