"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CargasGateway, PreparadorImagen } from "../application/puertos";
import type { ImagenAdjunta } from "../domain/modelos";
import { LIMITES_IMAGEN } from "../domain/reglas";

export interface OpcionesUseImagenes {
  readonly preparador: PreparadorImagen;
  readonly cargasGateway: CargasGateway;
}

export function useImagenes({ preparador, cargasGateway }: OpcionesUseImagenes) {
  const [imagenes, setImagenes] = useState<ImagenAdjunta[]>([]);
  const [avisoLimite, setAvisoLimite] = useState<string | null>(null);
  const urlsActivasRef = useRef<Set<string>>(new Set());

  const revocarUrl = useCallback((url: string) => {
    if (urlsActivasRef.current.has(url)) {
      URL.revokeObjectURL(url);
      urlsActivasRef.current.delete(url);
    }
  }, []);

  const procesarElemento = useCallback(
    async (localId: string, archivo: File) => {
      setImagenes((prev) =>
        prev.map((img) =>
          img.localId === localId ? { ...img, estado: "preparando", error: undefined } : img,
        ),
      );

      const preparada = await preparador.preparar(archivo);
      if (!preparada.ok) {
        setImagenes((prev) =>
          prev.map((img) =>
            img.localId === localId
              ? { ...img, estado: "error", error: preparada.error.mensaje }
              : img,
          ),
        );
        return;
      }

      setImagenes((prev) =>
        prev.map((img) =>
          img.localId === localId ? { ...img, estado: "subiendo", error: undefined } : img,
        ),
      );

      const subida = await cargasGateway.subirImagen(preparada.valor, "foto.jpg");
      if (!subida.ok) {
        setImagenes((prev) =>
          prev.map((img) =>
            img.localId === localId
              ? { ...img, estado: "error", error: subida.error.mensaje }
              : img,
          ),
        );
        return;
      }

      setImagenes((prev) =>
        prev.map((img) =>
          img.localId === localId
            ? { ...img, estado: "lista", cargaId: subida.valor.id, error: undefined }
            : img,
        ),
      );
    },
    [cargasGateway, preparador],
  );

  const agregarArchivos = useCallback(
    (archivos: FileList | readonly File[]) => {
      const lista = Array.from(archivos);
      if (lista.length === 0) {
        return;
      }
      setAvisoLimite(null);

      setImagenes((prev) => {
        const disponibles = Math.max(0, LIMITES_IMAGEN.maxPorMensaje - prev.length);
        if (lista.length > disponibles) {
          setAvisoLimite("Puedes adjuntar hasta 3 imágenes por mensaje");
        }
        const elegidos = lista.slice(0, disponibles);
        if (elegidos.length === 0) {
          return prev;
        }

        const nuevos: ImagenAdjunta[] = elegidos.map((archivo) => {
          const previewUrl = URL.createObjectURL(archivo);
          urlsActivasRef.current.add(previewUrl);
          return {
            localId: globalThis.crypto.randomUUID(),
            previewUrl,
            estado: "preparando",
            archivoOriginal: archivo,
          };
        });

        for (const item of nuevos) {
          void procesarElemento(item.localId, item.archivoOriginal);
        }

        return [...prev, ...nuevos];
      });
    },
    [procesarElemento],
  );

  const quitarImagen = useCallback(
    (localId: string) => {
      setAvisoLimite(null);
      setImagenes((prev) => {
        const encontrada = prev.find((img) => img.localId === localId);
        if (encontrada) {
          revocarUrl(encontrada.previewUrl);
        }
        return prev.filter((img) => img.localId !== localId);
      });
    },
    [revocarUrl],
  );

  const reintentarImagen = useCallback(
    (localId: string) => {
      const encontrada = imagenes.find((img) => img.localId === localId);
      if (encontrada) {
        void procesarElemento(encontrada.localId, encontrada.archivoOriginal);
      }
    },
    [imagenes, procesarElemento],
  );

  const marcarInvalidaPorCargaId = useCallback((cargaId?: string) => {
    setImagenes((prev) =>
      prev.map((img) => {
        if (!cargaId || img.cargaId === cargaId) {
          return {
            ...img,
            estado: "error",
            cargaId: undefined,
            error: "Esta imagen ya no es válida; vuelve a adjuntarla",
          };
        }
        return img;
      }),
    );
  }, []);

  const limpiarTodas = useCallback(() => {
    setAvisoLimite(null);
    setImagenes((prev) => {
      for (const img of prev) {
        revocarUrl(img.previewUrl);
      }
      return [];
    });
  }, [revocarUrl]);

  useEffect(() => {
    const urls = urlsActivasRef.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const subiendo = imagenes.some(
    (img) => img.estado === "preparando" || img.estado === "subiendo",
  );
  const idsListos = imagenes
    .filter((img): img is ImagenAdjunta & { readonly cargaId: string } =>
      img.estado === "lista" && Boolean(img.cargaId),
    )
    .map((img) => img.cargaId);

  return {
    imagenes,
    avisoLimite,
    subiendo,
    idsListos,
    agregarArchivos,
    quitarImagen,
    reintentarImagen,
    marcarInvalidaPorCargaId,
    limpiarTodas,
  };
}
