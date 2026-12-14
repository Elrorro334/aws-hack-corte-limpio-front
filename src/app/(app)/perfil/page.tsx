import { PantallaPerfil } from "@/modules/perfil";
import { obtenerPerfilServidor } from "@/server/perfil/obtenerPerfil";

export default async function PerfilPage({
  searchParams,
}: Readonly<{
  searchParams?: Promise<{ volver?: string | string[] }>;
}>) {
  const params = searchParams ? await searchParams : undefined;
  const volverCrudo = params?.volver;
  const volver = Array.isArray(volverCrudo) ? volverCrudo[0] : volverCrudo;
  const perfilInicial = await obtenerPerfilServidor();

  return <PantallaPerfil perfilInicial={perfilInicial} volver={volver} />;
}
