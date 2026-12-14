import "server-only";
import path from "node:path";
import { Font } from "@react-pdf/renderer";

let fuentesRegistradas = false;

export function registrarFuentesPdf(): void {
  if (fuentesRegistradas) {
    return;
  }

  const dir = path.join(process.cwd(), "src", "server", "pdf", "fuentes");
  Font.register({
    family: "Inter",
    fonts: [
      { src: path.join(dir, "Inter-Regular.ttf"), fontWeight: 400 },
      { src: path.join(dir, "Inter-SemiBold.ttf"), fontWeight: 600 },
      { src: path.join(dir, "Inter-Bold.ttf"), fontWeight: 700 },
    ],
  });
  fuentesRegistradas = true;
}
