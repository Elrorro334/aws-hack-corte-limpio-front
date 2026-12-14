export interface ContadorPropiosProps {
  propios: number;
  maximoPropios: number;
}

export function ContadorPropios({ propios, maximoPropios }: Readonly<ContadorPropiosProps>) {
  const lleno = propios >= maximoPropios;
  return (
    <span
      className={`text-xs font-medium ${lleno ? "text-peligro" : "text-texto-secundario"}`}
    >
      {propios} de {maximoPropios} materiales propios
    </span>
  );
}
