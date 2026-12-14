import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CotizacionPublicaDto } from "@/server/publico/obtenerCotizacionPublica";
import { reiniciarLimitePublico } from "@/server/seguridad/limiteIp";
import CotizacionPublicaNotFound from "./not-found";
import CotizacionPublicaPage, { generateMetadata } from "./page";

const { obtenerPublicaMock, notFoundMock, headersMock } = vi.hoisted(() => ({
  obtenerPublicaMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  headersMock: vi.fn(async () => new Headers({ "x-forwarded-for": "198.51.100.77" })),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("next/headers", () => ({
  headers: () => headersMock(),
}));

vi.mock("@/server/publico/obtenerCotizacionPublica", () => ({
  obtenerCotizacionPublica: (token: string) => obtenerPublicaMock(token),
}));

const TOKEN = "C".repeat(43);

// CA-007-14: precioUnitario * cantidad (333.34 * 3 = 1000.02) != importe (1000.00) por redondeo
const INSTANTANEA: CotizacionPublicaDto = {
  folio: "CL-01ABCDEF",
  emitidaEn: "2026-12-13T18:00:00Z",
  vigenteHasta: "2026-12-28",
  taller: {
    nombre: "Vidriería Norte",
    telefono: "5512345678",
    correo: "contacto@norte.mx",
    ciudad: "CDMX",
  },
  cliente: "Sra. María López",
  condiciones: "50 % anticipo al autorizar.",
  partidas: [
    {
      numero: 1,
      concepto: "Ventana corrediza",
      cantidad: 3,
      anchoMm: 1500,
      altoMm: 1200,
      medidas: "1.50 m × 1.20 m",
      linea: "Línea 2\"",
      acabado: "Natural",
      vidrio: "Claro 6 mm",
      areaVidrioM2: 5.4,
      metrosLinealesPerfil: 16.2,
      precioUnitario: 333.34,
      importe: 1000.0,
    },
  ],
  totales: {
    subtotal: 1000.0,
    ivaTasa: 0.16,
    iva: 160.0,
    total: 1160.0,
    moneda: "MXN",
  },
};

describe("app/(publico)/c/[token] (CA-007-09, CA-007-10, CA-007-14)", () => {
  beforeEach(() => {
    obtenerPublicaMock.mockReset();
    notFoundMock.mockClear();
    reiniciarLimitePublico();
  });

  it("CA_007_09_generateMetadataEsGenericoSinClienteFolioNiImportes", async () => {
    obtenerPublicaMock.mockResolvedValueOnce({ estado: "ok", cotizacion: INSTANTANEA });
    const meta = await generateMetadata({ params: Promise.resolve({ token: TOKEN }) });

    expect(meta.title).toBe("Cotización de Vidriería Norte");
    expect(meta.description).toBe("Consulta el detalle y descarga el PDF.");
    expect(meta.robots).toEqual({ index: false, follow: false });

    const serializado = JSON.stringify(meta);
    expect(serializado).not.toContain("María López");
    expect(serializado).not.toContain("CL-01ABCDEF");
    expect(serializado).not.toContain("1,160");
    expect(serializado).not.toContain("1160");

    obtenerPublicaMock.mockResolvedValueOnce({ estado: "no_disponible" });
    const metaNoDisp = await generateMetadata({ params: Promise.resolve({ token: "malo" }) });
    expect(metaNoDisp.robots).toEqual({ index: false, follow: false });
  });

  it("CA_007_14_RenderizaInstantaneaConImportesExactosSinRecalcularYContacto", async () => {
    obtenerPublicaMock.mockResolvedValueOnce({ estado: "ok", cotizacion: INSTANTANEA });
    const jsx = await CotizacionPublicaPage({ params: Promise.resolve({ token: TOKEN }) });
    render(jsx);

    expect(screen.getByRole("heading", { name: "Cotización" })).toBeInTheDocument();
    expect(screen.getByText(/CL-01ABCDEF/)).toBeInTheDocument();
    expect(screen.getByText("Vidriería Norte")).toBeInTheDocument();
    expect(screen.getByText("Sra. María López")).toBeInTheDocument();
    expect(screen.getByText("50 % anticipo al autorizar.")).toBeInTheDocument();

    // Importes exactos sin recalcular (333.34 * 3 != 1000.00)
    expect(screen.getAllByText(/\$333\.34/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\$1,000\.00/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("$160.00")).toBeInTheDocument();
    expect(screen.getByText("$1,160.00")).toBeInTheDocument();
    expect(screen.getByText("IVA (16 %)")).toBeInTheDocument();

    // Contacto y descarga PDF
    expect(screen.getByRole("link", { name: /Escribir por WhatsApp/i })).toHaveAttribute(
      "href",
      `https://wa.me/525512345678?text=${encodeURIComponent("Hola, vi la cotización CL-01ABCDEF")}`,
    );
    expect(screen.getByRole("link", { name: /Llamar/i })).toHaveAttribute("href", "tel:+525512345678");
    const enlacesPdf = screen.getAllByRole("link", { name: /Descargar PDF/i });
    expect(enlacesPdf.length).toBeGreaterThanOrEqual(1);
    expect(enlacesPdf[0]).toHaveAttribute("href", `/c/${TOKEN}/pdf`);
  });

  it("CA_007_10_LlamaNotFoundYRenderizaPagina404Uniforme", async () => {
    obtenerPublicaMock.mockResolvedValueOnce({ estado: "no_disponible" });
    await expect(
      CotizacionPublicaPage({ params: Promise.resolve({ token: "invalido" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);

    render(<CotizacionPublicaNotFound />);
    expect(
      screen.getByText(
        "Este enlace ya no está disponible. Pide a tu proveedor que te lo vuelva a enviar.",
      ),
    ).toBeInTheDocument();
  });

  it("maneja429YErrorDelServidorSinMostrarTrazas", async () => {
    obtenerPublicaMock.mockResolvedValueOnce({ estado: "limite_excedido", reintentarEnSegundos: 30 });
    const jsx429 = await CotizacionPublicaPage({ params: Promise.resolve({ token: TOKEN }) });
    const { rerender } = render(jsx429);
    expect(screen.getByRole("alert")).toHaveTextContent("30 segundos");

    obtenerPublicaMock.mockResolvedValueOnce({ estado: "error" });
    const jsxErr = await CotizacionPublicaPage({ params: Promise.resolve({ token: TOKEN }) });
    rerender(jsxErr);
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar esta cotización");
  });
});
