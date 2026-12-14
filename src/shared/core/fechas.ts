export const ZONA_HORARIA_MX = "America/Mexico_City";
export const MS_POR_DIA = 86_400_000;
export const MAX_DIAS_RANGO = 366;

const FECHA_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

const FORMATEADOR_CDMX = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HORARIA_MX,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function fechaHoyCdmx(ahora: Date = new Date()): string {
  return FORMATEADOR_CDMX.format(ahora);
}

export function parsearFechaUtc(fechaIso: string): number | null {
  if (!FECHA_ISO_RE.test(fechaIso)) {
    return null;
  }
  const [anioStr, mesStr, diaStr] = fechaIso.split("-");
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }
  return fecha.getTime();
}

export function tieneCaracterControl(texto: string): boolean {
  for (const caracter of texto) {
    const codigo = caracter.codePointAt(0) ?? 0;
    if (codigo <= 0x1f || codigo === 0x7f) {
      return true;
    }
  }
  return false;
}
