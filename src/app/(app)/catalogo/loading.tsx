export default function CargandoCatalogo() {
  return (
    <main className="space-y-6" aria-busy="true">
      <div className="space-y-2">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-borde/60 motion-reduce:animate-none" />
        <div className="h-4 w-72 animate-pulse rounded bg-borde/50 motion-reduce:animate-none" />
      </div>

      <div className="flex gap-2">
        <div className="h-11 w-28 animate-pulse rounded-lg bg-borde/60 motion-reduce:animate-none" />
        <div className="h-11 w-40 animate-pulse rounded-lg bg-borde/60 motion-reduce:animate-none" />
        <div className="h-11 w-32 animate-pulse rounded-lg bg-borde/60 motion-reduce:animate-none" />
      </div>

      <div
        role="status"
        aria-label="Cargando catálogo"
        className="space-y-3 rounded-xl border border-borde bg-superficie p-4"
      >
        <div className="h-12 w-full animate-pulse rounded-lg bg-borde/50 motion-reduce:animate-none" />
        <div className="h-12 w-full animate-pulse rounded-lg bg-borde/50 motion-reduce:animate-none" />
        <div className="h-12 w-full animate-pulse rounded-lg bg-borde/50 motion-reduce:animate-none" />
      </div>
    </main>
  );
}
