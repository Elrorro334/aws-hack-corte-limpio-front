import { ArrowRight, ClipboardList, MessageSquare, Ruler, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marca-azul";
const contenedor = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12";

function Empezar() {
  return (
    <Link href="/cotizar" prefetch={false} className={`inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-marca-azul px-5 py-3 font-semibold text-superficie transition-colors hover:bg-marca-azul-oscuro ${foco}`}>
      Empezar a cotizar <ArrowRight aria-hidden="true" className="size-5" />
    </Link>
  );
}

export function Portada() {
  return (
    <div className="bg-superficie">
      <header className="border-b border-borde">
        <div className={`${contenedor} flex min-h-[76px] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2`}>
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-marca-marino">
            <Image src="/isotipo-corte-limpio.png" alt="" width={40} height={40} className="size-10 object-contain" />
            Corte Limpio
          </div>
          <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-x-6">
            <a href="#como-funciona" className={`hidden min-h-11 items-center text-sm font-semibold text-texto-secundario hover:text-marca-azul sm:inline-flex ${foco}`}>Cómo funciona</a>
            <Link href="/cotizaciones" prefetch={false} className={`inline-flex min-h-11 items-center rounded-lg border border-borde px-3 text-sm font-semibold text-marca-marino transition-colors hover:bg-marca-azul-suave ${foco}`}>Mis cotizaciones</Link>
          </nav>
        </div>
      </header>

      <main id="contenido">
        <section aria-labelledby="portada-titulo" className="border-b border-borde bg-gradient-to-br from-superficie to-marca-azul-suave">
          <div className={`${contenedor} grid items-center gap-9 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-20`}>
            <div className="max-w-xl">
              <p className="mb-5 flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.16em] text-marca-azul-oscuro">
                <span aria-hidden="true" className="h-0.5 w-5 bg-marca-azul" /> Hecho para tu taller
              </p>
              <h1 id="portada-titulo" className="text-4xl leading-[1.08] font-bold tracking-[-0.05em] text-marca-marino sm:text-5xl xl:text-6xl">
                Cotiza tus trabajos de aluminio <span className="text-marca-azul-oscuro">con claridad.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-texto-secundario sm:text-lg">
                Ventanas, puertas y canceles: describe lo que te pidió el cliente y prepara una cotización con los precios de tu taller.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Empezar />
                <a href="#como-funciona" className={`inline-flex min-h-11 items-center font-semibold text-marca-azul-oscuro underline-offset-4 hover:underline ${foco}`}>Ver cómo funciona</a>
              </div>
              <p className="mt-5 flex items-start gap-2 text-sm leading-relaxed text-texto-secundario">
                <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-marca-azul-oscuro" /> Tú revisas las medidas y el precio antes de enviar.
              </p>
            </div>
            <figure className="relative overflow-hidden rounded-2xl border border-borde bg-marca-azul-suave shadow-sm">
              <Image src="/portada/ventana.svg" alt="Ventana corrediza de aluminio junto a un flexómetro y un croquis" width={720} height={570} preload className="h-auto w-full" />
              <figcaption className="absolute top-3 right-3 rounded-md bg-superficie px-3 py-1.5 text-xs font-semibold text-marca-marino sm:top-4 sm:right-4">Aluminio y vidrio</figcaption>
            </figure>
          </div>
        </section>

        <ComoFunciona />
        <ControlTaller />
      </main>

      <footer className="border-t border-borde">
        <div className={`${contenedor} flex flex-wrap justify-between gap-2 py-6 text-sm text-texto-secundario`}>
          <span className="font-bold text-marca-marino">Corte Limpio</span>
          <span>Para talleres de aluminio, vidrio y cancelería.</span>
        </div>
      </footer>
    </div>
  );
}

function ComoFunciona() {
  return (
    <section id="como-funciona" aria-labelledby="pasos-titulo" className={`${contenedor} py-14 sm:py-20`}>
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-marca-azul-oscuro">Del croquis a la cotización</p>
      <h2 id="pasos-titulo" className="text-3xl font-bold tracking-tight text-marca-marino sm:text-4xl">Así se usa en el taller</h2>
      <ol className="mt-7 grid gap-4 md:grid-cols-3">
        <li className="rounded-2xl border border-borde p-6">
          <MessageSquare aria-hidden="true" className="mb-4 size-6 text-marca-azul" />
          <h3 className="text-lg font-bold text-marca-marino">1. Cuenta qué vas a hacer</h3>
          <p className="mt-2 leading-relaxed text-texto-secundario">Escribe el pedido como se lo explicarías a un compañero. Agrega fotos o un croquis. Si tu celular lo permite, también puedes dictarlo.</p>
        </li>
        <li className="rounded-2xl border border-borde p-6">
          <Ruler aria-hidden="true" className="mb-4 size-6 text-marca-azul" />
          <h3 className="text-lg font-bold text-marca-marino">2. Revisa y ajusta</h3>
          <p className="mt-2 leading-relaxed text-texto-secundario">Corte Limpio prepara un borrador y señala lo que falta. Corrige medidas, cantidades y materiales, o pide un cambio sin empezar de cero.</p>
        </li>
        <li className="rounded-2xl border border-borde p-6">
          <ClipboardList aria-hidden="true" className="mb-4 size-6 text-marca-azul" />
          <h3 className="text-lg font-bold text-marca-marino">3. Envíala a tu cliente</h3>
          <p className="mt-2 leading-relaxed text-texto-secundario">Comparte por WhatsApp un enlace con los datos de tu taller. Tu cliente puede ver el detalle y descargar una copia en PDF.</p>
        </li>
      </ol>
    </section>
  );
}

function ControlTaller() {
  return (
    <section aria-labelledby="control-titulo" className="border-t border-borde bg-fondo">
      <div className={`${contenedor} grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14`}>
        <Image src="/portada/muestra.svg" alt="Croquis de ventana y cotización lista para revisar en un celular" width={560} height={340} className="h-auto w-full rounded-2xl border border-borde" />
        <div>
          <h2 id="control-titulo" className="text-3xl font-bold tracking-tight text-marca-marino sm:text-4xl">Tu taller, tus precios</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 leading-relaxed text-texto-secundario marker:text-marca-azul">
            <li>Actualiza tus precios de aluminio, vidrio y mano de obra. Agrega tus propias líneas y acabados.</li>
            <li>Encuentra trabajos por cliente o fecha, archiva los que ya no usas y consulta cuánto has cotizado en el mes.</li>
            <li>Decide cuándo compartir una cotización y cuándo dejar de compartirla. Si quieres, agrega una segunda verificación a tu cuenta.</li>
          </ul>
          <div className="mt-6"><Empezar /></div>
        </div>
      </div>
    </section>
  );
}
