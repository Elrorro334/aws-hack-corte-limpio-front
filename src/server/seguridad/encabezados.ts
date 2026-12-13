export function generarNonce(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let binario = "";
  for (const b of bytes) {
    binario += String.fromCodePoint(b);
  }
  return btoa(binario);
}

export function construirCsp(nonce: string, esProduccion = process.env.NODE_ENV === "production"): string {
  const scriptSrc = esProduccion
    ? `'self' 'nonce-${nonce}' 'strict-dynamic'`
    : `'self' 'nonce-${nonce}' 'unsafe-eval' 'unsafe-inline'`;

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

export function aplicarEncabezadosSeguridad(
  headers: Headers,
  nonce: string,
  esProduccion = process.env.NODE_ENV === "production",
): void {
  headers.set("Content-Security-Policy", construirCsp(nonce, esProduccion));
  headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
}
