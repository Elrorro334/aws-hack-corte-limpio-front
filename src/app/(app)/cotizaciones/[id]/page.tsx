import { PantallaCotizacion } from "@/modules/cotizaciones";

export default async function CotizacionDetallePage({
  params,
  searchParams,
}: Readonly<{
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ compartir?: string | string[] }>;
}>) {
  const { id } = await params;
  const query = searchParams ? await searchParams : undefined;
  const compartir = Array.isArray(query?.compartir) ? query?.compartir[0] : query?.compartir;
  return <PantallaCotizacion id={id} abrirCompartirInicial={compartir === "1"} />;
}
