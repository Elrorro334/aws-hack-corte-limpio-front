import type { ReactNode } from "react";

export interface CampoProps {
  id: string;
  etiqueta: string;
  opcional?: boolean;
  ayuda?: string;
  error?: string | null;
  children: ReactNode;
}

export function Campo({ id, etiqueta, opcional = false, ayuda, error, children }: Readonly<CampoProps>) {
  const errorId = error ? `${id}-error` : undefined;
  const ayudaId = ayuda ? `${id}-ayuda` : undefined;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-slate-900">
          {etiqueta}
        </label>
        {opcional ? <span className="text-xs text-slate-600">Opcional</span> : null}
      </div>
      {children}
      {ayuda ? (
        <p id={ayudaId} className="text-xs text-slate-600">
          {ayuda}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
