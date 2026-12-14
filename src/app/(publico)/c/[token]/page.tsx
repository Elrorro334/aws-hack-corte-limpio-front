import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { VistaCotizacionPublica } from "@/modules/compartir";
import { obtenerCotizacionPublica } from "@/server/publico/obtenerCotizacionPublica";
import { extraerIpCliente, verificarLimitePublico } from "@/server/seguridad/limiteIp";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: Readonly<{
  params: Promise<{ token: string }>;
}>): Promise<Metadata> {
  const { token } = await params;
  const resultado = await obtenerCotizacionPublica(token);

  if (resultado.estado !== "ok") {
    return {
      title: "Cotización no disponible — Corte Limpio",
      description: "Este enlace ya no está disponible.",
      robots: { index: false, follow: false },
    };
  }

  const titulo = `Cotización de ${resultado.cotizacion.taller.nombre}`;
  const descripcion = "Consulta el detalle y descarga el PDF.";

  return {
    title: titulo,
    description: descripcion,
    robots: { index: false, follow: false },
    openGraph: {
      title: titulo,
      description: descripcion,
    },
  };
}

export default async function CotizacionPublicaPage({
  params,
}: Readonly<{
  params: Promise<{ token: string }>;
}>) {
  const { token } = await params;
  const cabeceras = await headers();
  const limite = verificarLimitePublico(extraerIpCliente(cabeceras));

  if (!limite.permitido) {
    return (
      <main className="py-10">
        <div
          role="alert"
          className="mx-auto max-w-md rounded-xl border border-alerta/40 bg-alerta-suave p-6 text-center"
        >
          <h1 className="text-lg font-bold text-marca-marino">Demasiadas solicitudes</h1>
          <p className="mt-2 text-sm text-texto-secundario">
            Intenta abrir esta cotización de nuevo en {limite.reintentarEnSegundos} segundos.
          </p>
        </div>
      </main>
    );
  }

  const resultado = await obtenerCotizacionPublica(token);

  if (resultado.estado === "no_disponible") {
    notFound();
  }

  if (resultado.estado === "limite_excedido") {
    return (
      <main className="py-10">
        <div
          role="alert"
          className="mx-auto max-w-md rounded-xl border border-alerta/40 bg-alerta-suave p-6 text-center"
        >
          <h1 className="text-lg font-bold text-marca-marino">Demasiadas solicitudes</h1>
          <p className="mt-2 text-sm text-texto-secundario">
            Intenta de nuevo en {resultado.reintentarEnSegundos} segundos.
          </p>
        </div>
      </main>
    );
  }

  if (resultado.estado === "error") {
    return (
      <main className="py-10">
        <div
          role="alert"
          className="mx-auto max-w-md rounded-xl border border-peligro/30 bg-peligro-suave p-6 text-center"
        >
          <h1 className="text-lg font-bold text-marca-marino">
            No pudimos cargar esta cotización
          </h1>
          <p className="mt-2 text-sm text-texto-secundario">
            Intenta recargar la página en unos segundos.
          </p>
        </div>
      </main>
    );
  }

  return <VistaCotizacionPublica cotizacion={resultado.cotizacion} token={token} />;
}
