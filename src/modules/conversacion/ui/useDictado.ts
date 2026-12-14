"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReconocedorVoz } from "../application/puertos";
import { CLAVE_AVISO_DICTADO, mensajeErrorDictado } from "../domain/reglas";

const MAX_DICTADO_MS = 60_000;

function leerBanderaAviso(): boolean {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(CLAVE_AVISO_DICTADO) === "1";
  } catch {
    return false;
  }
}

function guardarBanderaAviso(): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CLAVE_AVISO_DICTADO, "1");
    }
  } catch {
    // Modo privado sin localStorage
  }
}

export interface OpcionesUseDictado {
  readonly reconocedor: ReconocedorVoz;
  readonly onTextoFinal: (texto: string) => void;
}

export function useDictado({ reconocedor, onTextoFinal }: OpcionesUseDictado) {
  const [escuchando, setEscuchando] = useState(false);
  const [textoProvisional, setTextoProvisional] = useState("");
  const [errorDictado, setErrorDictado] = useState<string | null>(null);
  const [mostrarAvisoPrivacidad, setMostrarAvisoPrivacidad] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTextoFinalRef = useRef(onTextoFinal);
  useEffect(() => {
    onTextoFinalRef.current = onTextoFinal;
  }, [onTextoFinal]);

  const limpiarTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const iniciarReconocimiento = useCallback(() => {
    setErrorDictado(null);
    setTextoProvisional("");
    setEscuchando(true);
    limpiarTimer();
    timerRef.current = setTimeout(() => {
      reconocedor.detener();
      setEscuchando(false);
      setTextoProvisional("");
    }, MAX_DICTADO_MS);

    reconocedor.iniciar({
      onResultado: (evento) => {
        if (evento.esFinal) {
          setTextoProvisional("");
          onTextoFinalRef.current(evento.texto);
        } else {
          setTextoProvisional(evento.texto);
        }
      },
      onError: (codigo) => {
        limpiarTimer();
        setEscuchando(false);
        setTextoProvisional("");
        setErrorDictado(mensajeErrorDictado(codigo));
      },
      onFin: () => {
        limpiarTimer();
        setEscuchando(false);
        setTextoProvisional("");
      },
    });
  }, [limpiarTimer, reconocedor]);

  const alternarDictado = useCallback(() => {
    if (escuchando) {
      limpiarTimer();
      reconocedor.detener();
      setEscuchando(false);
      setTextoProvisional("");
      return;
    }

    if (!leerBanderaAviso()) {
      setMostrarAvisoPrivacidad(true);
      return;
    }

    iniciarReconocimiento();
  }, [escuchando, iniciarReconocimiento, limpiarTimer, reconocedor]);

  const confirmarAvisoPrivacidad = useCallback(() => {
    guardarBanderaAviso();
    setMostrarAvisoPrivacidad(false);
    iniciarReconocimiento();
  }, [iniciarReconocimiento]);

  const cancelarAvisoPrivacidad = useCallback(() => {
    setMostrarAvisoPrivacidad(false);
  }, []);

  useEffect(() => {
    return () => {
      limpiarTimer();
      reconocedor.detener();
    };
  }, [limpiarTimer, reconocedor]);

  return {
    disponible: reconocedor.disponible,
    escuchando,
    textoProvisional,
    errorDictado,
    mostrarAvisoPrivacidad,
    alternarDictado,
    confirmarAvisoPrivacidad,
    cancelarAvisoPrivacidad,
  };
}
