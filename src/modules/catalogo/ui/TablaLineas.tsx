"use client";

import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { GrupoLinea, MaterialPersonal } from "../domain/modelos";
import { CeldaPrecioEditable } from "./CeldaPrecioEditable";
import { InsigniaOrigen } from "./InsigniaOrigen";
import { InterruptorActivo } from "./InterruptorActivo";

export interface TablaLineasProps {
  grupos: readonly GrupoLinea[];
  limiteAlcanzado: boolean;
  guardandoId: string | null;
  erroresPorId: Readonly<Record<string, string>>;
  onGuardarPrecio: (material: MaterialPersonal, precioTexto: string) => Promise<string | null>;
  onCambiarActivo: (material: MaterialPersonal, activo: boolean) => void;
  onSolicitarRestablecer: (material: MaterialPersonal) => void;
  onSolicitarEliminar: (material: MaterialPersonal) => void;
  onSolicitarAgregarAcabado: (nombreLinea: string) => void;
  onSolicitarRenombrarLinea: (grupo: GrupoLinea) => void;
  onSolicitarRenombrarAcabado: (material: MaterialPersonal, nombreAcabado: string) => void;
}

function claveFila(material: MaterialPersonal): string {
  return `${material.categoria}:${material.clave}`;
}

export function TablaLineas({
  grupos,
  limiteAlcanzado,
  guardandoId,
  erroresPorId,
  onGuardarPrecio,
  onCambiarActivo,
  onSolicitarRestablecer,
  onSolicitarEliminar,
  onSolicitarAgregarAcabado,
  onSolicitarRenombrarLinea,
  onSolicitarRenombrarAcabado,
}: Readonly<TablaLineasProps>) {
  if (grupos.length === 0) {
    return (
      <div className="rounded-xl border border-borde bg-superficie p-6 text-center text-sm text-texto-secundario">
        No hay líneas de aluminio registradas.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {grupos.map((grupo) => (
        <section
          key={grupo.claveLinea}
          aria-label={`Línea ${grupo.nombreLinea}`}
          className="rounded-xl border border-borde bg-superficie p-4 shadow-xs"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-borde pb-2">
            <h3 className="text-base font-bold text-marca-marino">{grupo.nombreLinea}</h3>
            <div className="flex flex-wrap items-center gap-2">
              {grupo.renombrable ? (
                <button
                  type="button"
                  onClick={() => onSolicitarRenombrarLinea(grupo)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-texto hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Renombrar línea</span>
                </button>
              ) : null}
              <button
                type="button"
                disabled={limiteAlcanzado}
                onClick={() => onSolicitarAgregarAcabado(grupo.nombreLinea)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-3 py-2 text-xs font-semibold text-marca-azul hover:bg-marca-azul hover:text-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Agregar acabado</span>
              </button>
            </div>
          </div>

          {/* Tarjetas en móvil */}
          <ul className="space-y-3 sm:hidden">
            {grupo.acabados.map(({ material, nombreAcabado }) => {
              const id = claveFila(material);
              const guardando = guardandoId === id;
              const errorFila = erroresPorId[id];

              return (
                <li key={id} className="space-y-2 rounded-lg border border-borde bg-fondo p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-marca-marino">{nombreAcabado}</p>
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

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div>
                      <span className="block text-xs text-texto-secundario">Precio (MXN/ml)</span>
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
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-texto hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Restablecer precio base</span>
                      </button>
                    ) : null}

                    {material.origen === "propio" ? (
                      <button
                        type="button"
                        disabled={guardando}
                        aria-label={`Editar nombre de ${material.nombre}`}
                        onClick={() => onSolicitarRenombrarAcabado(material, nombreAcabado)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-texto hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        <span>Editar nombre</span>
                      </button>
                    ) : null}

                    {material.origen === "propio" ? (
                      <button
                        type="button"
                        disabled={guardando}
                        onClick={() => onSolicitarEliminar(material)}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs font-semibold text-peligro hover:bg-peligro/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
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

          {/* Tabla en escritorio */}
          <table className="hidden w-full border-collapse text-left text-sm sm:table">
            <thead>
              <tr className="border-b border-borde text-xs font-semibold uppercase tracking-wide text-texto-secundario">
                <th scope="col" className="py-2 pr-4">
                  Acabado
                </th>
                <th scope="col" className="px-4 py-2">
                  Precio (MXN/ml)
                </th>
                <th scope="col" className="px-4 py-2">
                  Origen
                </th>
                <th scope="col" className="px-4 py-2">
                  Activo
                </th>
                <th scope="col" className="py-2 pl-4 text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borde">
              {grupo.acabados.map(({ material, nombreAcabado }) => {
                const id = claveFila(material);
                const guardando = guardandoId === id;
                const errorFila = erroresPorId[id];

                return (
                  <tr key={id} className="align-middle">
                    <td className="py-2.5 pr-4">
                      <span className="font-medium text-marca-marino">{nombreAcabado}</span>
                      {errorFila ? (
                        <p role="alert" className="mt-1 text-xs font-medium text-peligro">
                          {errorFila}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5">
                      <CeldaPrecioEditable
                        nombre={material.nombre}
                        precioUnitario={material.precioUnitario}
                        origen={material.origen}
                        precioBase={material.precioBase}
                        guardando={guardando}
                        onGuardar={(texto) => onGuardarPrecio(material, texto)}
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <InsigniaOrigen origen={material.origen} />
                    </td>
                    <td className="px-4 py-2.5">
                      <InterruptorActivo
                        nombre={material.nombre}
                        activo={material.activo}
                        deshabilitado={guardando}
                        onCambiar={(nuevo) => onCambiarActivo(material, nuevo)}
                      />
                    </td>
                    <td className="py-2.5 pl-4 text-right">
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
                          aria-label={`Editar nombre de ${material.nombre}`}
                          onClick={() => onSolicitarRenombrarAcabado(material, nombreAcabado)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-texto hover:bg-marca-azul-suave hover:text-marca-azul focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          <span>Editar nombre</span>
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
        </section>
      ))}
    </div>
  );
}
