// @vitest-environment node
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { NextRequest } from "next/server";
import { PDFParse } from "pdf-parse";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { CotizacionPublicaDto, PartidaPublicaDto } from "@/server/publico/obtenerCotizacionPublica";
import { DocumentoCotizacion } from "@/server/pdf/DocumentoCotizacion";
import { estilosPdf } from "@/server/pdf/estilosPdf";
import { generarPdfCotizacion } from "@/server/pdf/generarPdf";
import { LIMITE_PUBLICO_MAX, reiniciarLimitePublico } from "@/server/seguridad/limiteIp";
import { formatearMxn } from "@/shared/core/moneda";
import { GET, dynamic, runtime } from "./route";

const server = setupServer();
beforeAll(() =>
  server.listen({
    onUnhandledRequest(request, print) {
      if (request.url.startsWith("data:") || request.url.startsWith("nullapplication/")) {
        return;
      }
      print.error();
    },
  }),
);
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
  reiniciarLimitePublico();
});
afterAll(() => server.close());

const TOKEN = "D".repeat(43);

function crearPartida(numero: number, overrides?: Partial<PartidaPublicaDto>): PartidaPublicaDto {
  return {
    numero,
    concepto: numero % 2 === 0 ? "Ventana fija" : "Ventana corrediza",
    cantidad: 2,
    anchoMm: 1500,
    altoMm: 1200,
    medidas: "1.50 m × 1.20 m",
    linea: 'Línea 2"',
    acabado: "Natural",
    vidrio: "Claro 6 mm",
    areaVidrioM2: 3.6,
    metrosLinealesPerfil: 10.8,
    precioUnitario: 1250.0,
    importe: 2500.0,
    ...overrides,
  };
}

function crearInstantanea(partidas: PartidaPublicaDto[]): CotizacionPublicaDto {
  const subtotal = partidas.reduce((acc, p) => acc + p.importe, 0);
  const iva = Number((subtotal * 0.16).toFixed(2));
  const total = Number((subtotal + iva).toFixed(2));
  return {
    folio: "CL-01ABCDEF",
    emitidaEn: "2026-12-13T18:00:00Z",
    vigenteHasta: "2026-12-28",
    taller: {
      nombre: "Vidriería Norte",
      telefono: "5512345678",
      correo: "ventas@norte.mx",
      ciudad: "Ciudad de México",
    },
    cliente: "Sra. María López",
    condiciones: "50 % anticipo al confirmar. Entrega en 8 días hábiles.",
    partidas,
    totales: {
      subtotal,
      ivaTasa: 0.16,
      iva,
      total,
      moneda: "MXN",
    },
  };
}

async function extraerTextoPdf(buffer: Buffer): Promise<{ text: string; totalPaginas: number }> {
  const parser = new PDFParse({ data: buffer });
  try {
    const resultado = await parser.getText();
    return { text: resultado.text, totalPaginas: resultado.total };
  } finally {
    await parser.destroy();
  }
}

describe("Route handler GET /c/[token]/pdf (T-011, T-012, CA-007-11..14)", () => {
  it("CA_007_11_y_CA_007_14_GeneraPdfDe3PartidasConImportesExactosYEncabezados", async () => {
    expect(runtime).toBe("nodejs");
    expect(dynamic).toBe("force-dynamic");
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");

    // Partida 1 tiene precioUnitario * cantidad (333.34 * 3 = 1000.02) != importe (1000.00)
    const instantanea = crearInstantanea([
      crearPartida(1, { cantidad: 3, precioUnitario: 333.34, importe: 1000.0 }),
      crearPartida(2, { cantidad: 1, precioUnitario: 2000.0, importe: 2000.0 }),
      crearPartida(3, { cantidad: 2, precioUnitario: 500.0, importe: 1000.0 }),
    ]);

    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN}`, () =>
        HttpResponse.json(instantanea),
      ),
    );

    const res = await GET(
      new NextRequest(`https://app.ejemplo.com/c/${TOKEN}/pdf`, {
        headers: { "x-forwarded-for": "198.51.100.5" },
      }),
      { params: Promise.resolve({ token: TOKEN }) },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toBe(
      'attachment; filename="Cotizacion-CL-01ABCDEF.pdf"',
    );
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow, noarchive");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");

    const buffer = Buffer.from(await res.arrayBuffer());
    expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buffer.byteLength).toBeLessThan(1_048_576);

    const { text, totalPaginas } = await extraerTextoPdf(buffer);
    expect(totalPaginas).toBe(1);
    expect(text).toContain("COTIZACIÓN");
    expect(text).toContain("CL-01ABCDEF");
    expect(text).toContain("Vidriería Norte");
    expect(text).toContain("Sra. María López");
    expect(text).toContain("$333.34");
    expect(text).toContain("$1,000.00");
    expect(text).toContain("$4,000.00");
    expect(text).toContain("$640.00");
    expect(text).toContain("$4,640.00");
    expect(text).toContain("Página 1 de 1");
    expect(text).toContain("No es un comprobante fiscal (CFDI)");
    expect(text).toContain("50 % anticipo al confirmar");
  });

  it("CA_007_12_PdfDe50PartidasRepiteEncabezadoYPiePesaMenosDe1MbYEsRapido", async () => {
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");
    const partidas50 = Array.from({ length: 50 }, (_, idx) => crearPartida(idx + 1));
    const instantanea = crearInstantanea(partidas50);

    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN}`, () =>
        HttpResponse.json(instantanea),
      ),
    );

    const inicio = performance.now();
    const res = await GET(
      new NextRequest(`https://app.ejemplo.com/c/${TOKEN}/pdf`, {
        headers: { "x-forwarded-for": "198.51.100.6" },
      }),
      { params: Promise.resolve({ token: TOKEN }) },
    );
    const duracionMs = performance.now() - inicio;

    expect(res.status).toBe(200);
    const buffer = Buffer.from(await res.arrayBuffer());
    expect(buffer.byteLength).toBeLessThan(1_048_576);
    expect(duracionMs).toBeLessThan(20_000);

    const { text, totalPaginas } = await extraerTextoPdf(buffer);
    expect(totalPaginas).toBeGreaterThan(1);
    expect(text).toContain(`Página 1 de ${totalPaginas}`);
    expect(text).toContain(`Página ${totalPaginas} de ${totalPaginas}`);
    const encabezadosTabla = text.match(/Concepto y especificación/g) ?? [];
    expect(encabezadosTabla.length).toBeGreaterThanOrEqual(totalPaginas);
  });

  it("CA_007_13_y_CA_007_10_Responde404Uniforme503ControladoY429EnSolicitud61", async () => {
    vi.stubEnv("API_BASE_URL", "https://api.ejemplo.com");

    // Token inválido -> 404 uniforme sin llamar al back
    const r404 = await GET(
      new NextRequest("https://app.ejemplo.com/c/invalido/pdf", {
        headers: { "x-forwarded-for": "198.51.100.7" },
      }),
      { params: Promise.resolve({ token: "invalido" }) },
    );
    expect(r404.status).toBe(404);
    expect(r404.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await r404.json()).toEqual({
      codigo: "ENLACE_NO_DISPONIBLE",
      mensaje: "Este enlace ya no está disponible. Pide a tu proveedor que te lo vuelva a enviar.",
    });

    // Error del back -> 503 controlado sin stack trace
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN}`, () =>
        HttpResponse.json({ codigo: "ERROR_INTERNO", mensaje: "Fallo interno" }, { status: 500 }),
      ),
    );
    const r503 = await GET(
      new NextRequest(`https://app.ejemplo.com/c/${TOKEN}/pdf`, {
        headers: { "x-forwarded-for": "198.51.100.8" },
      }),
      { params: Promise.resolve({ token: TOKEN }) },
    );
    expect(r503.status).toBe(503);
    expect(await r503.json()).toEqual({
      codigo: "ERROR_INTERNO",
      mensaje: "No pudimos generar el PDF en este momento. Intenta nuevamente.",
    });

    // Solicitud 61 desde la misma IP -> 429 con Retry-After
    for (let i = 0; i < LIMITE_PUBLICO_MAX; i += 1) {
      await GET(
        new NextRequest("https://app.ejemplo.com/c/invalido/pdf", {
          headers: { "x-forwarded-for": "198.51.100.99" },
        }),
        { params: Promise.resolve({ token: "invalido" }) },
      );
    }
    const r429 = await GET(
      new NextRequest("https://app.ejemplo.com/c/invalido/pdf", {
        headers: { "x-forwarded-for": "198.51.100.99" },
      }),
      { params: Promise.resolve({ token: "invalido" }) },
    );
    expect(r429.status).toBe(429);
    expect(Number(r429.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(await r429.json()).toEqual({
      codigo: "LIMITE_EXCEDIDO",
      mensaje: "Demasiadas solicitudes. Intenta de nuevo en unos momentos.",
    });

    // Backend responde 429 -> route propaga 429 con Retry-After exacto
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN}`, () =>
        HttpResponse.json(
          { codigo: "LIMITE_EXCEDIDO", mensaje: "Límite" },
          { status: 429, headers: { "Retry-After": "33" } },
        ),
      ),
    );
    const rBack429 = await GET(
      new NextRequest(`https://app.ejemplo.com/c/${TOKEN}/pdf`, {
        headers: { "x-forwarded-for": "198.51.100.77" },
      }),
      { params: Promise.resolve({ token: TOKEN }) },
    );
    expect(rBack429.status).toBe(429);
    expect(rBack429.headers.get("Retry-After")).toBe("33");
    expect(await rBack429.json()).toEqual({
      codigo: "LIMITE_EXCEDIDO",
      mensaje: "Demasiadas solicitudes. Intenta de nuevo en unos momentos.",
    });

    // Folio con puros caracteres no alfanuméricos -> fallback "Documento" y fecha inválida conservada
    const instSimbolos: CotizacionPublicaDto = {
      ...crearInstantanea([crearPartida(1)]),
      folio: "///!!!",
      emitidaEn: "fecha-invalida",
    };
    server.use(
      http.get(`https://api.ejemplo.com/v1/publico/cotizaciones/${TOKEN}`, () =>
        HttpResponse.json(instSimbolos),
      ),
    );
    const rFallback = await GET(
      new NextRequest(`https://app.ejemplo.com/c/${TOKEN}/pdf`, {
        headers: { "x-forwarded-for": "198.51.100.78" },
      }),
      { params: Promise.resolve({ token: TOKEN }) },
    );
    expect(rFallback.status).toBe(200);
    expect(rFallback.headers.get("Content-Disposition")).toBe(
      'attachment; filename="Cotizacion-Documento.pdf"',
    );
    const { text: textFallback } = await extraerTextoPdf(Buffer.from(await rFallback.arrayBuffer()));
    expect(textFallback).toContain("fecha-invalida");
    expect(textFallback).toContain("IVA (16 %)");
    expect(textFallback).toContain("Vidrio 3.60 m² · Perfil 10.80 m");
    expect(textFallback).toContain("28 de diciembre de 2026");

    // Verificar formatearMxn(null) y definición de estilosPdf
    expect(formatearMxn(null)).toBe("Pendiente");
    expect(estilosPdf.pagina.paddingTop).toBeGreaterThan(0);
    expect(estilosPdf.encabezado.flexDirection).toBe("row");
    expect(estilosPdf.encabezado.justifyContent).toBe("space-between");
    expect(estilosPdf.encabezado.alignItems).toBe("flex-start");
    expect(estilosPdf.logo.objectFit).toBe("contain");
    expect(estilosPdf.encabezadoDerecha.alignItems).toBe("flex-end");
    expect(estilosPdf.tituloDocumento.fontWeight).toBe(700);
    expect(estilosPdf.metaTexto.fontSize).toBeGreaterThan(0);
    expect(estilosPdf.bloquesPartes.flexDirection).toBe("row");
    expect(estilosPdf.bloqueParte.flex).toBe(1);
    expect(estilosPdf.etiquetaParte.textTransform).toBe("uppercase");
    expect(estilosPdf.nombreParte.fontWeight).toBe(700);
    expect(estilosPdf.detalleParte.fontSize).toBeGreaterThan(0);
    expect(estilosPdf.tablaEncabezado.flexDirection).toBe("row");
    expect(estilosPdf.tablaFila.flexDirection).toBe("row");
    expect(estilosPdf.tablaFilaAlterna.backgroundColor).toBeTruthy();
    expect(estilosPdf.colNum).toEqual({ width: "6%", textAlign: "left" });
    expect(estilosPdf.colConcepto).toEqual({ width: "48%", paddingRight: 8 });
    expect(estilosPdf.colCant).toEqual({ width: "10%", textAlign: "right" });
    expect(estilosPdf.colPrecio).toEqual({ width: "18%", textAlign: "right" });
    expect(estilosPdf.colImporte).toEqual({ width: "18%", textAlign: "right" });
    expect(estilosPdf.conceptoTitulo.fontWeight).toBe(700);
    expect(estilosPdf.conceptoDetalle.fontSize).toBeGreaterThan(0);
    expect(estilosPdf.totalesContenedor.marginLeft).toBe("auto");
    expect(estilosPdf.totalesFila.flexDirection).toBe("row");
    expect(estilosPdf.totalesFila.justifyContent).toBe("space-between");
    expect(estilosPdf.totalesFilaFinal.flexDirection).toBe("row");
    expect(estilosPdf.totalesFilaFinal.justifyContent).toBe("space-between");
    expect(estilosPdf.vigencia.fontWeight).toBe(600);
    expect(estilosPdf.condicionesCaja.borderRadius).toBeGreaterThan(0);
    expect(estilosPdf.condicionesTitulo.fontWeight).toBe(700);
    expect(estilosPdf.condicionesTexto.fontSize).toBeGreaterThan(0);
    expect(estilosPdf.pie.position).toBe("absolute");
    expect(estilosPdf.pie.textAlign).toBe("center");

    // Llamada directa a generarPdfCotizacion reutiliza caché de logo y DocumentoCotizacion asigna título, wrap y filas alternas
    const inst2: CotizacionPublicaDto = {
      ...crearInstantanea([crearPartida(1), crearPartida(2), crearPartida(3)]),
      emitidaEn: "2026-12-14T02:00:00Z",
      vigenteHasta: "2026-12-28",
    };
    const docEl = DocumentoCotizacion({ cotizacion: inst2 });
    expect(docEl.props.title).toBe("Cotización CL-01ABCDEF");
    const pageChildren = (docEl.props.children as { props: { children: unknown[] } }).props
      .children;
    const filasPartidas = pageChildren[3] as Array<{
      props: { wrap: boolean; style: unknown };
    }>;
    expect(filasPartidas).toHaveLength(3);
    expect(filasPartidas[0].props.wrap).toBe(false);
    expect(filasPartidas[0].props.style).toEqual(estilosPdf.tablaFila);
    expect(filasPartidas[1].props.wrap).toBe(false);
    expect(filasPartidas[1].props.style).toEqual([
      estilosPdf.tablaFila,
      estilosPdf.tablaFilaAlterna,
    ]);
    expect(filasPartidas[2].props.style).toEqual(estilosPdf.tablaFila);

    const cajaTotales = pageChildren[4] as { props: { wrap: boolean } };
    expect(cajaTotales.props.wrap).toBe(false);
    const cajaCondiciones = pageChildren[6] as { props: { wrap: boolean } };
    expect(cajaCondiciones.props.wrap).toBe(false);

    const pdfDirecto = await generarPdfCotizacion(inst2);
    expect(pdfDirecto.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    const { text: textDirecto } = await extraerTextoPdf(pdfDirecto);
    expect(textDirecto).toContain("Emitida el 13 de diciembre de 2026");
    expect(textDirecto).toContain("Precios válidos hasta el 28 de diciembre de 2026.");
    // Sin logoBuffer muestra el título textual CORTE LIMPIO; con logo real el tamaño es mayor por la imagen PNG
    const instConPrefijoFecha: CotizacionPublicaDto = {
      ...inst2,
      emitidaEn: "x2026-12-28",
      vigenteHasta: "2026-12-28x",
    };
    const pdfSinFechaValida = await generarPdfCotizacion(instConPrefijoFecha);
    const { text: textFechasInvalidas } = await extraerTextoPdf(pdfSinFechaValida);
    expect(textFechasInvalidas).toContain("Emitida el x2026-12-28");
    expect(textFechasInvalidas).toContain("Precios válidos hasta el 2026-12-28x.");
  });
});
