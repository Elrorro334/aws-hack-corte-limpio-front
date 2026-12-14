import "server-only";

export const LIMITE_PUBLICO_MAX = 60;
export const VENTANA_PUBLICA_MS = 5 * 60 * 1000;
export const MAX_IPS_SEGUIDAS = 10_000;

const registrosPorIp = new Map<string, number[]>();

export function extraerIpCliente(headers: Pick<Headers, "get">): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const primera = xff.split(",")[0]?.trim();
    if (primera) {
      return primera;
    }
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  return "desconocida";
}

export function verificarLimitePublico(
  ip: string,
  ahoraMs = Date.now(),
): { readonly permitido: boolean; readonly reintentarEnSegundos: number } {
  const corte = ahoraMs - VENTANA_PUBLICA_MS;
  const existentes = registrosPorIp.get(ip) ?? [];
  const vigentes = existentes.filter((marca) => marca > corte);

  if (vigentes.length >= LIMITE_PUBLICO_MAX) {
    registrosPorIp.set(ip, vigentes);
    const masAntigua = vigentes[0] ?? ahoraMs;
    const restanteMs = Math.max(1000, masAntigua + VENTANA_PUBLICA_MS - ahoraMs);
    return {
      permitido: false,
      reintentarEnSegundos: Math.ceil(restanteMs / 1000),
    };
  }

  if (!registrosPorIp.has(ip) && registrosPorIp.size >= MAX_IPS_SEGUIDAS) {
    const primeraClave = registrosPorIp.keys().next().value;
    if (primeraClave !== undefined) {
      registrosPorIp.delete(primeraClave);
    }
  }

  vigentes.push(ahoraMs);
  registrosPorIp.set(ip, vigentes);
  return { permitido: true, reintentarEnSegundos: 0 };
}

export function reiniciarLimitePublico(): void {
  registrosPorIp.clear();
}
