"use client";

export interface InterruptorActivoProps {
  nombre: string;
  activo: boolean;
  deshabilitado?: boolean;
  onCambiar: (nuevoValor: boolean) => void;
}

export function InterruptorActivo({
  nombre,
  activo,
  deshabilitado = false,
  onCambiar,
}: Readonly<InterruptorActivoProps>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={`${activo ? "Desactivar" : "Activar"} ${nombre}`}
      disabled={deshabilitado}
      onClick={() => onCambiar(!activo)}
      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-azul disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-200 motion-reduce:transition-none ${
          activo
            ? "border-marca-azul bg-marca-azul"
            : "border-borde bg-fondo"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-superficie shadow-xs transition-transform duration-200 motion-reduce:transition-none ${
            activo ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}
