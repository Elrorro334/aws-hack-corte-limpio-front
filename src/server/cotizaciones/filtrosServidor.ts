import "server-only";
import { z } from "zod";

const FECHA_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const CURSOR_BUSQUEDA_RE = /^[A-Za-z0-9_-]{1,160}$/;
const MS_POR_DIA = 86_400_000;
const MAX_DIAS_RANGO = 366;

const FORMATEADOR_CDMX = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Mexico_City",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function hoyCdmx(): string {
  const partes = FORMATEADOR_CDMX.formatToParts(new Date());
  const anio = partes.find((p) => p.type === "year")?.value ?? "1970";
  const mes = partes.find((p) => p.type === "month")?.value ?? "01";
  const dia = partes.find((p) => p.type === "day")?.value ?? "01";
  return `${anio}-${mes}-${dia}`;
}

function parsearFechaUtc(valor: string): number | null {
  if (!FECHA_ISO_RE.test(valor)) {
    return null;
  }
  const [anioStr, mesStr, diaStr] = valor.split("-");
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

function sinCaracteresControl(valor: string): boolean {
  for (const caracter of valor) {
    const codigo = caracter.codePointAt(0) ?? 0;
    if (codigo <= 0x1f || codigo === 0x7f) {
      return false;
    }
  }
  return true;
}

export const ESQUEMA_BUSQUEDA_SERVIDOR = z
  .object({
    q: z
      .string()
      .min(2)
      .max(80)
      .refine((v) => v.trim().length >= 2, "q muy corto")
      .refine(sinCaracteresControl, "caracter de control")
      .optional(),
    estado: z.enum(["todas", "completas", "por_completar"]).optional(),
    desde: z
      .string()
      .refine((v) => parsearFechaUtc(v) !== null, "fecha invalida")
      .optional(),
    hasta: z
      .string()
      .refine((v) => parsearFechaUtc(v) !== null, "fecha invalida")
      .optional(),
    archivadas: z.boolean().optional(),
    limite: z.number().int().min(1).max(50).optional(),
    cursor: z.string().regex(CURSOR_BUSQUEDA_RE).optional(),
  })
  .strict()
  .superRefine((datos, ctx) => {
    const hoy = hoyCdmx();
    if (datos.desde && datos.desde > hoy) {
      ctx.addIssue({ code: "custom", path: ["desde"], message: "desde futura" });
    }
    if (datos.hasta && datos.hasta > hoy) {
      ctx.addIssue({ code: "custom", path: ["hasta"], message: "hasta futura" });
    }
    if (datos.desde && datos.hasta) {
      const desdeMs = parsearFechaUtc(datos.desde);
      const hastaMs = parsearFechaUtc(datos.hasta);
      if (desdeMs !== null && hastaMs !== null) {
        if (desdeMs > hastaMs) {
          ctx.addIssue({ code: "custom", path: ["desde"], message: "rango invertido" });
        } else if ((hastaMs - desdeMs) / MS_POR_DIA > MAX_DIAS_RANGO) {
          ctx.addIssue({ code: "custom", path: ["hasta"], message: "rango excedido" });
        }
      }
    }
  });

export type CuerpoBusquedaValidado = z.infer<typeof ESQUEMA_BUSQUEDA_SERVIDOR>;

export interface FiltrosUrlValidados {
  archivadas: boolean;
  estado: "todas" | "completas" | "por_completar";
  desde?: string;
  hasta?: string;
}

const ESQUEMA_ESTADO_URL = z.enum(["todas", "completas", "por_completar"]);

export function parsearFiltrosUrl(params: {
  vista?: string | string[];
  estado?: string | string[];
  desde?: string | string[];
  hasta?: string | string[];
}): FiltrosUrlValidados {
  const archivadas = params.vista === "archivadas";
  const estadoRaw = typeof params.estado === "string" ? params.estado : undefined;
  const estadoRes = estadoRaw ? ESQUEMA_ESTADO_URL.safeParse(estadoRaw) : null;
  const estado = estadoRes?.success ? estadoRes.data : "todas";

  const hoy = hoyCdmx();
  const desdeRaw = typeof params.desde === "string" ? params.desde : undefined;
  const hastaRaw = typeof params.hasta === "string" ? params.hasta : undefined;

  let desde =
    desdeRaw && parsearFechaUtc(desdeRaw) !== null && desdeRaw <= hoy ? desdeRaw : undefined;
  let hasta =
    hastaRaw && parsearFechaUtc(hastaRaw) !== null && hastaRaw <= hoy ? hastaRaw : undefined;

  if (desde && hasta) {
    const desdeMs = parsearFechaUtc(desde)!;
    const hastaMs = parsearFechaUtc(hasta)!;
    if (desdeMs > hastaMs || (hastaMs - desdeMs) / MS_POR_DIA > MAX_DIAS_RANGO) {
      desde = undefined;
      hasta = undefined;
    }
  }

  return {
    archivadas,
    estado,
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
  };
}
