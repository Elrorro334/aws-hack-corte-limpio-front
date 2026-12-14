"use client";

import { Percent, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Boton } from "@/shared/ui";
import type { CasosUsoCatalogo } from "../application/casosUso";
import type { CatalogoPersonal, CategoriaCatalogo, MaterialPersonal } from "../domain/modelos";
import { agruparPorLinea } from "../domain/reglas";
import { AvisoCatalogoBase } from "./AvisoCatalogoBase";
import { ContadorPropios } from "./ContadorPropios";
import { DialogoAjusteMasivo } from "./DialogoAjusteMasivo";
import { DialogoConfirmacion } from "./DialogoConfirmacion";
import { DialogoNuevaLinea } from "./DialogoNuevaLinea";
import { DialogoNuevoVidrio } from "./DialogoNuevoVidrio";
import { DialogoRenombrar } from "./DialogoRenombrar";
import { TablaCategoria } from "./TablaCategoria";
import { TablaLineas } from "./TablaLineas";
import { useCatalogoPersonal } from "./useCatalogoPersonal";

export interface PaginaCatalogoProps {
  disponible: boolean;
  catalogoInicial?: CatalogoPersonal;
  casosUso: CasosUsoCatalogo;
}

const PESTANAS: ReadonlyArray<{ id: CategoriaCatalogo; etiqueta: string }> = [
  { id: "vidrio", etiqueta: "Vidrios" },
  { id: "perfil", etiqueta: "Líneas de aluminio" },
  { id: "mano_obra", etiqueta: "Mano de obra" },
];

const CATALOGO_VACIO: CatalogoPersonal = {
  materiales: [],
  limites: { propios: 0, maximoPropios: 200 },
};

export function PaginaCatalogo({
  disponible,
  catalogoInicial,
  casosUso,
}: Readonly<PaginaCatalogoProps>) {
  const {
    catalogo,
    guardandoId,
    erroresPorId,
    anuncio,
    mostrarAvisoInactivo,
    guardarPrecio,
    cambiarActivo,
    crearVidrio,
    crearLinea,
    borrarMaterial,
    renombrar,
    aplicarAjusteMasivo,
  } = useCatalogoPersonal(catalogoInicial ?? CATALOGO_VACIO, casosUso);

  const [pestana, setPestana] = useState<CategoriaCatalogo>("vidrio");
  const [dialogoVidrio, setDialogoVidrio] = useState(false);
  const [dialogoLinea, setDialogoLinea] = useState<{ abierto: boolean; lineaFija?: string }>({
    abierto: false,
  });
  const [dialogoAjuste, setDialogoAjuste] = useState(false);
  const [renombrado, setRenombrado] = useState<{
    campo: "linea" | "acabado";
    valorInicial: string;
    materiales: readonly MaterialPersonal[];
  } | null>(null);
  const [confirmacion, setConfirmacion] = useState<{
    tipo: "restablecer" | "eliminar";
    material: MaterialPersonal;
    procesando: boolean;
    error: string | null;
  } | null>(null);

  const vidrios = useMemo(
    () => catalogo.materiales.filter((m) => m.categoria === "vidrio"),
    [catalogo.materiales],
  );
  const gruposLineas = useMemo(() => agruparPorLinea(catalogo.materiales), [catalogo.materiales]);
  const manoObra = useMemo(
    () => catalogo.materiales.filter((m) => m.categoria === "mano_obra"),
    [catalogo.materiales],
  );

  if (!disponible) {
    return (
      <main className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-marca-marino sm:text-3xl">
          Mi catálogo
        </h1>
        <div
          role="status"
          className="rounded-xl border border-borde bg-superficie p-6 text-sm text-texto"
        >
          Esta función estará disponible pronto.
        </div>
      </main>
    );
  }

  const sinPersonalizaciones = catalogo.materiales.every((m) => m.origen === "base");
  const limiteAlcanzado = catalogo.limites.propios >= catalogo.limites.maximoPropios;

  async function confirmarAccionMaterial() {
    if (!confirmacion) {
      return;
    }
    setConfirmacion((prev) => (prev ? { ...prev, procesando: true, error: null } : null));
    const errorApi = await borrarMaterial(confirmacion.material);
    if (errorApi) {
      setConfirmacion((prev) => (prev ? { ...prev, procesando: false, error: errorApi } : null));
      return;
    }
    setConfirmacion(null);
  }

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-marca-marino sm:text-3xl">
            Mi catálogo
          </h1>
          <p className="mt-1 text-sm text-texto-secundario">
            Ajusta tus precios, activa materiales y registra tus propias líneas de aluminio.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <Boton
              variante="secundario"
              onClick={() => setDialogoAjuste(true)}
            >
              <Percent className="h-4 w-4" aria-hidden="true" />
              <span>Ajuste masivo</span>
            </Boton>
            <Boton
              variante="secundario"
              disabled={limiteAlcanzado}
              onClick={() => setDialogoLinea({ abierto: true })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Nueva línea</span>
            </Boton>
            <Boton
              variante="primario"
              disabled={limiteAlcanzado}
              onClick={() => setDialogoVidrio(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Nuevo vidrio</span>
            </Boton>
          </div>
          <ContadorPropios
            propios={catalogo.limites.propios}
            maximoPropios={catalogo.limites.maximoPropios}
          />
        </div>
      </div>

      {sinPersonalizaciones ? <AvisoCatalogoBase /> : null}

      <div aria-live="polite" className="sr-only">
        {anuncio}
      </div>

      {anuncio ? (
        <p
          role="status"
          className="rounded-lg border border-marca-azul/30 bg-marca-azul-suave px-4 py-2.5 text-sm font-medium text-marca-marino"
        >
          {anuncio}
        </p>
      ) : null}

      <div
        role="tablist"
        aria-label="Categorías del catálogo"
        className="flex flex-wrap gap-2 border-b border-borde pb-3"
      >
        {PESTANAS.map((tab) => {
          const activa = pestana === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => setPestana(tab.id)}
              className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul ${
                activa
                  ? "bg-marca-azul text-superficie"
                  : "border border-borde bg-superficie text-texto hover:bg-marca-azul-suave hover:text-marca-azul"
              }`}
            >
              {tab.etiqueta}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {pestana === "vidrio" ? (
          <TablaCategoria
            materiales={vidrios}
            etiquetaPrecio="Precio (MXN/m²)"
            guardandoId={guardandoId}
            erroresPorId={erroresPorId}
            onGuardarPrecio={guardarPrecio}
            onCambiarActivo={cambiarActivo}
            onSolicitarRestablecer={(material) =>
              setConfirmacion({ tipo: "restablecer", material, procesando: false, error: null })
            }
            onSolicitarEliminar={(material) =>
              setConfirmacion({ tipo: "eliminar", material, procesando: false, error: null })
            }
          />
        ) : null}

        {pestana === "perfil" ? (
          <TablaLineas
            grupos={gruposLineas}
            limiteAlcanzado={limiteAlcanzado}
            guardandoId={guardandoId}
            erroresPorId={erroresPorId}
            onGuardarPrecio={guardarPrecio}
            onCambiarActivo={cambiarActivo}
            onSolicitarRestablecer={(material) =>
              setConfirmacion({ tipo: "restablecer", material, procesando: false, error: null })
            }
            onSolicitarEliminar={(material) =>
              setConfirmacion({ tipo: "eliminar", material, procesando: false, error: null })
            }
            onSolicitarAgregarAcabado={(nombreLinea) =>
              setDialogoLinea({ abierto: true, lineaFija: nombreLinea })
            }
            onSolicitarRenombrarLinea={(grupo) =>
              setRenombrado({
                campo: "linea",
                valorInicial: grupo.nombreLinea,
                materiales: grupo.acabados.map((a) => a.material),
              })
            }
            onSolicitarRenombrarAcabado={(material, nombreAcabado) =>
              setRenombrado({ campo: "acabado", valorInicial: nombreAcabado, materiales: [material] })
            }
          />
        ) : null}

        {pestana === "mano_obra" ? (
          <TablaCategoria
            materiales={manoObra}
            etiquetaPrecio="Precio (MXN/pieza)"
            guardandoId={guardandoId}
            erroresPorId={erroresPorId}
            onGuardarPrecio={guardarPrecio}
            onCambiarActivo={cambiarActivo}
            onSolicitarRestablecer={(material) =>
              setConfirmacion({ tipo: "restablecer", material, procesando: false, error: null })
            }
            onSolicitarEliminar={(material) =>
              setConfirmacion({ tipo: "eliminar", material, procesando: false, error: null })
            }
          />
        ) : null}
      </div>

      {mostrarAvisoInactivo ? (
        <p className="rounded-lg border border-alerta/50 bg-alerta/10 px-4 py-2.5 text-xs font-medium text-texto">
          Los materiales inactivos no se usan en cotizaciones nuevas; las partidas que los usen
          quedarán sin precio.
        </p>
      ) : null}

      {dialogoVidrio ? (
        <DialogoNuevoVidrio onCrear={crearVidrio} onCerrar={() => setDialogoVidrio(false)} />
      ) : null}

      {dialogoLinea.abierto ? (
        <DialogoNuevaLinea
          lineaFija={dialogoLinea.lineaFija}
          onCrearLinea={crearLinea}
          onCerrar={() => setDialogoLinea({ abierto: false })}
        />
      ) : null}

      {renombrado ? (
        <DialogoRenombrar
          titulo={
            renombrado.campo === "linea"
              ? `Renombrar línea ${renombrado.valorInicial}`
              : `Editar acabado ${renombrado.valorInicial}`
          }
          etiqueta={renombrado.campo === "linea" ? "Nombre de la línea" : "Nombre del acabado"}
          valorInicial={renombrado.valorInicial}
          onGuardar={(texto) => renombrar(renombrado.materiales, renombrado.campo, texto)}
          onCerrar={() => setRenombrado(null)}
        />
      ) : null}

      {dialogoAjuste ? (
        <DialogoAjusteMasivo
          materiales={catalogo.materiales}
          onAplicar={aplicarAjusteMasivo}
          onCerrar={() => setDialogoAjuste(false)}
        />
      ) : null}

      {confirmacion ? (
        <DialogoConfirmacion
          titulo={
            confirmacion.tipo === "eliminar"
              ? `Eliminar ${confirmacion.material.nombre}`
              : `Restablecer precio base de ${confirmacion.material.nombre}`
          }
          descripcion={
            confirmacion.tipo === "eliminar"
              ? `Se eliminará "${confirmacion.material.nombre}" de tu catálogo personal. Las cotizaciones ya creadas conservan sus importes.`
              : `El precio de "${confirmacion.material.nombre}" volverá al valor base de Corte Limpio.`
          }
          etiquetaConfirmar={confirmacion.tipo === "eliminar" ? "Eliminar" : "Restablecer"}
          procesando={confirmacion.procesando}
          error={confirmacion.error}
          onConfirmar={() => {
            void confirmarAccionMaterial();
          }}
          onCerrar={() => setConfirmacion(null)}
        />
      ) : null}
    </main>
  );
}
