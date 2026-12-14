import { NextResponse, type NextRequest } from "next/server";
import { generarPdfCotizacion } from "@/server/pdf/generarPdf";
import { obtenerCotizacionPublica } from "@/server/publico/obtenerCotizacionPublica";
import { extraerIpCliente, verificarLimitePublico } from "@/server/seguridad/limiteIp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function encabezadosBasePdf(): Headers {
  const headers = new Headers();
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

function sanitizarFolioArchivo(folio: string): string {
  const limpio = folio.replaceAll(/[^A-Za-z0-9_-]/g, "");
  return limpio.length > 0 ? limpio : "Documento";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const headersBase = encabezadosBasePdf();
  const ip = extraerIpCliente(request.headers);
  const limite = verificarLimitePublico(ip);

  if (!limite.permitido) {
    headersBase.set("Retry-After", String(limite.reintentarEnSegundos));
    return NextResponse.json(
      {
        codigo: "LIMITE_EXCEDIDO",
        mensaje: "Demasiadas solicitudes. Intenta de nuevo en unos momentos.",
      },
      { status: 429, headers: headersBase },
    );
  }

  const { token } = await context.params;
  const resultado = await obtenerCotizacionPublica(token);

  if (resultado.estado === "no_disponible") {
    return NextResponse.json(
      {
        codigo: "ENLACE_NO_DISPONIBLE",
        mensaje: "Este enlace ya no está disponible. Pide a tu proveedor que te lo vuelva a enviar.",
      },
      { status: 404, headers: headersBase },
    );
  }

  if (resultado.estado === "limite_excedido") {
    headersBase.set("Retry-After", String(resultado.reintentarEnSegundos));
    return NextResponse.json(
      {
        codigo: "LIMITE_EXCEDIDO",
        mensaje: "Demasiadas solicitudes. Intenta de nuevo en unos momentos.",
      },
      { status: 429, headers: headersBase },
    );
  }

  if (resultado.estado === "error") {
    return NextResponse.json(
      {
        codigo: "ERROR_INTERNO",
        mensaje: "No pudimos generar el PDF en este momento. Intenta nuevamente.",
      },
      { status: 503, headers: headersBase },
    );
  }

  try {
    const buffer = await generarPdfCotizacion(resultado.cotizacion);
    const folioArchivo = sanitizarFolioArchivo(resultado.cotizacion.folio);
    headersBase.set("Content-Type", "application/pdf");
    headersBase.set("Content-Disposition", `attachment; filename="Cotizacion-${folioArchivo}.pdf"`);
    headersBase.set("Content-Length", String(buffer.byteLength));
    return new NextResponse(new Uint8Array(buffer), { status: 200, headers: headersBase });
  } catch {
    return NextResponse.json(
      {
        codigo: "ERROR_INTERNO",
        mensaje: "No pudimos generar el PDF en este momento. Intenta nuevamente.",
      },
      { status: 503, headers: headersBase },
    );
  }
}
