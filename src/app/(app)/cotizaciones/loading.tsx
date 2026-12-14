export default function CargandoCotizaciones() {
  return (
    <main className="space-y-6" role="status" aria-label="Cargando cotizaciones">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-borde motion-reduce:animate-none" />
          <div className="h-4 w-72 animate-pulse rounded bg-borde/70 motion-reduce:animate-none" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-24 animate-pulse rounded-lg bg-borde motion-reduce:animate-none" />
          <div className="h-11 w-28 animate-pulse rounded-lg bg-borde motion-reduce:animate-none" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((indice) => (
          <div
            key={indice}
            className="min-h-[104px] animate-pulse rounded-xl border border-borde bg-superficie p-4 motion-reduce:animate-none"
          >
            <div className="h-3 w-20 rounded bg-borde" />
            <div className="mt-4 h-6 w-36 rounded bg-borde" />
          </div>
        ))}
      </div>

      <div className="min-h-[76px] animate-pulse rounded-xl border border-borde bg-superficie p-4 motion-reduce:animate-none">
        <div className="h-11 w-full rounded-lg bg-fondo" />
      </div>

      <div className="space-y-3">
        {[0, 1, 2].map((indice) => (
          <div
            key={indice}
            className="min-h-[132px] animate-pulse rounded-xl border border-borde bg-superficie p-5 motion-reduce:animate-none"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="h-5 w-40 rounded bg-borde" />
              <div className="h-6 w-24 rounded bg-borde" />
            </div>
            <div className="mt-3 h-4 w-3/4 rounded bg-fondo" />
            <div className="mt-4 flex gap-3">
              <div className="h-4 w-20 rounded bg-fondo" />
              <div className="h-4 w-36 rounded bg-fondo" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
