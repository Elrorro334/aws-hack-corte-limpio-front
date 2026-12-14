import { PantallaCotizacion } from "@/modules/cotizaciones";

export default async function CotizacionDetallePage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  return <PantallaCotizacion id={id} />;
}
