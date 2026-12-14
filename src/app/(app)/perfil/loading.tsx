import { IndicadorCarga } from "@/shared/ui";

export default function PerfilLoading() {
  return (
    <main className="py-8">
      <IndicadorCarga mensaje="Cargando datos del taller..." />
    </main>
  );
}
