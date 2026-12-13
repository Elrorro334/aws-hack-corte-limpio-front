const METODOS_MUTACION = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function normalizarOrigen(valor: string): string | null {
  try {
    return new URL(valor).origin;
  } catch {
    return null;
  }
}

export function validarOrigenMutacion(
  request: {
    method: string;
    headers: Headers;
    nextUrl?: { origin: string };
    url?: string;
  },
  appBaseUrl?: string,
): boolean {
  if (!METODOS_MUTACION.has(request.method.toUpperCase())) {
    return true;
  }

  const originHeader = request.headers.get("origin");
  const secFetchSite = request.headers.get("sec-fetch-site");

  if (!originHeader) {
    return secFetchSite !== "cross-site";
  }

  const origenPeticion = normalizarOrigen(originHeader);
  if (!origenPeticion) {
    return false;
  }

  const origenesPermitidos = new Set<string>();
  if (appBaseUrl) {
    const base = normalizarOrigen(appBaseUrl);
    if (base) origenesPermitidos.add(base);
  }

  if (request.nextUrl?.origin) {
    origenesPermitidos.add(request.nextUrl.origin);
  } else if (request.url) {
    const urlOrigin = normalizarOrigen(request.url);
    if (urlOrigin) origenesPermitidos.add(urlOrigin);
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (host) {
    const fromHost = normalizarOrigen(`${proto}://${host}`);
    if (fromHost) origenesPermitidos.add(fromHost);
  }

  return origenesPermitidos.has(origenPeticion);
}
