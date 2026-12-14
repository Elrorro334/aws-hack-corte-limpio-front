import Image from "next/image";

export default function PublicoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-fondo">
      <header className="border-b border-borde bg-superficie">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image
              src="/isotipo-corte-limpio.png"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span className="text-base font-bold tracking-tight text-marca-marino">
              Corte Limpio
            </span>
          </div>
          <span className="text-xs font-medium text-texto-secundario">Cotización digital</span>
        </div>
      </header>
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">{children}</div>
    </div>
  );
}
