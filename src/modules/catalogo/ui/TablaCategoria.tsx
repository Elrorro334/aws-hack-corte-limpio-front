"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import type { MaterialPersonal } from "../domain/modelos";
import { CeldaPrecioEditable } from "./CeldaPrecioEditable";
import { InsigniaOrigen } from "./InsigniaOrigen";
import { InterruptorActivo } from "./InterruptorActivo";

export interface TablaCategoriaProps {
  materiales: readonly MaterialPersonal[];
  etiquetaPrecio: string;
  guardandoId: string | null;
  erroresPorId: Readonly<Record<string, string>>;
  onGuardarPrecio: (material: MaterialPersonal, precioTexto: string) => Promise<string | null>;
  onCambiarActivo: (material: MaterialPersonal, activo: boolean) => void;
  onSolicitarRestablecer: (material: MaterialPersonal) => void;
  onSolicitarEliminar: (material: MaterialPersonal) => void;
}

function claveFila(material: MaterialPersonal): string {
  return `${material.categoria}:${material.clave}`;
}

export function TablaCategoria({
  materiales,
  etiquetaPrecio,
  guardandoId,
  erroresPorId,
  onGuardarPrecio,
  onCambiarActivo,
  onSolicitarRestablecer,
  onSolicitarEliminar,
}: Readonly<TablaCategoriaProps>) {
  if (materiales.length === 0) {
    return (
      <div className="rounded-xl border border-borde bg-superficie p-6 text-center text-sm text-texto-secundario">
        No hay materiales registrados en esta categoría.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Vista tarjetas en móvil (< 640 px) */}
      <ul className="space-y-3 sm:hidden">
        {materiales.map((material) => {
          const id = claveFila(material);
          const guardando = guardandoId === id;
          const errorFila = erroresPorId[id];

          return (
            <li
              key={id}
              className="space-y-3 rounded-xl border border-borde bg-superficie p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-marca-marino">{material.nombre}</p>
                  <div className="mt-1">
                    <InsigniaOrigen origen={material.origen} />
                  </div>
                </div>
                <InterruptorActivo
                  nombre={material.nombre}
                  activo={material.activo}
                  deshabilitado={guardando}
                  onCambiar={(nuevo) => onCambiarActivo(material, nuevo)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-2">
                <div>
                  <span className="block text-xs text-texto-secundario">{etiquetaPrecio}</span>
                  <CeldaPrecioEditable
                    nombre={material.nombre}
                    precioUnitario={material.precioUnitario}
                    origen={material.origen}
                    precioBase={material.precioBase}
                    guardando={guardando}
                    onGuardar={(texto) => onGuardarPrecio(material, texto)}
                  />
                </div>

                {material.origen === "ajustado" ? (
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() => onSolicitarRestablecer(material)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-borde bg-fondo px-3 py-2 text-xs font-semibold text-texto hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Restablecer precio base</span>
                  </button>
                ) : null}

                {material.origen === "propio" ? (
                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() => onSolicitarEliminar(material)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-borde bg-fondo px-3 py-2 text-xs font-semibold text-peligro hover:bg-peligro/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                ) : null}
              </div>

              {errorFila ? (
                <p role="alert" className="text-xs font-medium text-peligro">
                  {errorFila}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Vista tabla en escritorio (>= 640 px) */}
      <div className="hidden overflow-hidden rounded-xl border border-borde bg-superficie shadow-xs sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-borde bg-fondo text-xs font-semibold uppercase tracking-wide text-texto-secundario">
              <th scope="col" className="px-4 py-3">
                Nombre
              </th>
              <th scope="col" className="px-4 py-3">
                {etiquetaPrecio}
              </th>
              <th scope="col" className="px-4 py-3">
                Origen
              </th>
              <th scope="col" className="px-4 py-3">
                Activo
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {materiales.map((material) => {
              const id = claveFila(material);
              const guardando = guardandoId === id;
              const errorFila = erroresPorId[id];

              return (
                <tr key={id} className="align-middle">
                  <td className="px-4 py-3">
                    <span className="font-medium text-marca-marino">{material.nombre}</span>
                    {errorFila ? (
                      <p role="alert" className="mt-1 text-xs font-medium text-peligro">
                        {errorFila}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <CeldaPrecioEditable
                      nombre={material.nombre}
                      precioUnitario={material.precioUnitario}
                      origen={material.origen}
                      precioBase={material.precioBase}
                      guardando={guardando}
                      onGuardar={(texto) => onGuardarPrecio(material, texto)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <InsigniaOrigen origen={material.origen} />
                  </td>
                  <td className="px-4 py-3">
                    <InterruptorActivo
                      nombre={material.nombre}
                      activo={material.activo}
                      deshabilitado={guardando}
                      onCambiar={(nuevo) => onCambiarActivo(material, nuevo)}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {material.origen === "ajustado" ? (
                      <button
                        type="button"
                        disabled={guardando}
                        onClick={() => onSolicitarRestablecer(material)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-texto-secundario hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Restablecer precio base</span>
                      </button>
                    ) : null}

                    {material.origen === "propio" ? (
                      <button
                        type="button"
                        disabled={guardando}
                        onClick={() => onSolicitarEliminar(material)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-peligro hover:bg-peligro/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>Eliminar</span>
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
