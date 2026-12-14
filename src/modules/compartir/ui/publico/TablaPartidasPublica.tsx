import { formatearMxn } from "@/shared/core/moneda";
import type { PartidaPublica } from "../../domain/modelos";

export interface TablaPartidasPublicaProps {
  partidas: ReadonlyArray<PartidaPublica>;
}

export function TablaPartidasPublica({ partidas }: Readonly<TablaPartidasPublicaProps>) {
  return (
    <section aria-label="Detalle de partidas" className="space-y-3">
      <h2 className="text-base font-bold text-marca-marino">Partidas ({partidas.length})</h2>

      {/* Tarjetas en móvil (< 640 px) */}
      <ul className="space-y-3 sm:hidden">
        {partidas.map((p) => (
          <li
            key={p.numero}
            className="rounded-xl border border-borde bg-superficie p-4 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-texto-secundario">Partida {p.numero}</p>
                <h3 className="text-sm font-bold text-marca-marino">{p.concepto}</h3>
              </div>
              <p className="text-base font-bold tabular-nums text-marca-marino">
                {formatearMxn(p.importe)}
              </p>
            </div>
            <p className="mt-1.5 text-xs text-texto-secundario">
              {p.medidas} · {p.linea} {p.acabado} · Vidrio {p.vidrio}
            </p>
            <p className="mt-1 text-xs text-texto-secundario">
              Vidrio {p.areaVidrioM2.toFixed(2)} m² · Perfil {p.metrosLinealesPerfil.toFixed(2)} ml
            </p>
            <div className="mt-2 flex items-center justify-between border-t border-borde pt-2 text-xs text-texto">
              <span>Cantidad: {p.cantidad}</span>
              <span className="tabular-nums">P. unitario: {formatearMxn(p.precioUnitario)}</span>
            </div>
          </li>
        ))}
      </ul>

      {/* Tabla en escritorio (>= 640 px) */}
      <div className="hidden overflow-x-auto rounded-xl border border-borde bg-superficie sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-marca-marino text-superficie">
              <th scope="col" className="px-3 py-2.5 text-xs font-semibold">
                #
              </th>
              <th scope="col" className="px-3 py-2.5 text-xs font-semibold">
                Concepto y especificación
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold">
                Cant.
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold">
                Precio unitario
              </th>
              <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold">
                Importe
              </th>
            </tr>
          </thead>
          <tbody>
            {partidas.map((p, idx) => (
              <tr
                key={p.numero}
                className={idx % 2 === 1 ? "border-t border-borde bg-fondo" : "border-t border-borde bg-superficie"}
              >
                <td className="px-3 py-3 align-top font-semibold tabular-nums text-texto-secundario">
                  {p.numero}
                </td>
                <td className="px-3 py-3 align-top">
                  <p className="font-semibold text-marca-marino">{p.concepto}</p>
                  <p className="mt-0.5 text-xs text-texto-secundario">
                    {p.medidas} · {p.linea} {p.acabado} · Vidrio {p.vidrio}
                  </p>
                  <p className="text-xs text-texto-secundario">
                    Vidrio {p.areaVidrioM2.toFixed(2)} m² · Perfil{" "}
                    {p.metrosLinealesPerfil.toFixed(2)} ml
                  </p>
                </td>
                <td className="px-3 py-3 text-right align-top tabular-nums text-texto">
                  {p.cantidad}
                </td>
                <td className="px-3 py-3 text-right align-top tabular-nums text-texto">
                  {formatearMxn(p.precioUnitario)}
                </td>
                <td className="px-3 py-3 text-right align-top font-semibold tabular-nums text-marca-marino">
                  {formatearMxn(p.importe)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
