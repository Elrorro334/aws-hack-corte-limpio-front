# Checklist 001: Copiloto de cotización (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check; la excepción de P5 está registrada en ADR-0001.
- [x] La copia del contrato `contracts/openapi.yaml` está sincronizada con el backend (v0.2.1).
- [x] Las tareas son atómicas y trazables.
- [ ] URL del API desplegado disponible (o respuestas de ejemplo preparadas).

## Criterios específicos de esta spec

- [x] `npm run lint` pasa con las reglas de `eslint-plugin-boundaries`.
- [x] Solo `infrastructure` usa `fetch` y los tipos generados del contrato (en cliente; `src/server` en BFF).
- [x] No hay variantes `dark:` ni detección de tema.
- [x] El cliente no calcula precios ni totales.
- [x] Ninguna URL del API está fija en el código y nada sensible usa `NEXT_PUBLIC_`.
- [x] Ningún token es accesible desde JavaScript del navegador.
- [x] Solo `src/server` habla con el backend.
- [x] Los tipos se generan desde el contrato vigente.
- [ ] El dominio de Amplify está en `CORS_ORIGINS` del backend.

## Definition of Done (DoD)

- [ ] Todas las tareas de `tasks.md` están completas (faltan T-020, T-029 y ejecución en vivo de T-019, T-030, T-031).
- [ ] CA-001-01 a CA-001-21 verificados en entorno desplegado (unitarias e integración MSW en verde).
- [x] `npm run build` y `npm run lint` sin errores.
- [x] Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias (`97.31 %` líneas/sentencias, `92.34 %` ramas, `96.21 %` funciones).
- [ ] Puntaje de mutación ≥ 90 % (StrykerJS pendiente de corrida completa en CI Linux).
- [ ] Pruebas de integración (MSW) en verde y de smoke (Playwright) pendientes tras despliegue.
- [x] Matriz OWASP verificada en código y `npm audit --omit=dev` sin vulnerabilidades altas o críticas (`0` encontradas); gitleaks, CodeQL y SBOM configurados en `.github/workflows/{ci,codeql}.yml`.
- [x] No hay secretos en el diff.
- [x] `specs/requirements.md` y `memory.md` actualizados.
- [x] Commits pequeños con Conventional Commits.

## Evidencia

| Criterio | Evidencia |
|----------|-----------|
| CA-001-01 | `FormularioDescripcion.test.tsx` (`CA_001_01_GeneraBorradorMuestraIndicadorYNavegaACotizacion`) |
| CA-001-02 | `VistaCotizacion.test.tsx` (`CA_001_02_MuestraPartidasCompletasYTotalesDelApiSinRecalcular`) |
| CA-001-03 | `VistaCotizacion.test.tsx` (`CA_001_03_y_CA_001_04_ResaltaIncompletaYSinPrecioYRecalculaAlGuardar`) |
| CA-001-04 | `VistaCotizacion.test.tsx` (`CA_001_03_y_CA_001_04_ResaltaIncompletaYSinPrecioYRecalculaAlGuardar`) |
| CA-001-05 | `VistaCotizacion.test.tsx` (`CA_001_05_Ante404MuestraNoEncontradaConEnlaceACotizar`) |
| CA-001-06 | `FormularioDescripcion.test.tsx` (`CA_001_06_Ante503ConservaTextoYReintentaConMismaClaveIdempotencia`) |
| CA-001-07 | Escaneo sobre `src/` sin secretos, `NEXT_PUBLIC_API_BASE_URL` ni URLs fijas (T-021) |
| CA-001-08 | Escaneo sobre `src/` sin variantes `dark:` (T-021) y pruebas en `componentes.test.tsx` |
| CA-001-09 | `overflow-x-hidden` y grillas responsivas; prueba smoke en `tests/smoke/cotizador.spec.ts` pendiente de navegador |
| CA-001-10 | `FormularioDescripcion.test.tsx` (`CA_001_10_ValidaDescripcionVaciaYExcedidaDe2000Caracteres`) |
| CA-001-11 | Pendiente de despliegue en Amplify Hosting (T-020) |
| CA-001-12 | `seguridad.test.ts` (redirect a `/api/auth/login?returnTo=...`) y `auth.test.ts` (PKCE + callback) |
| CA-001-13 | `auth.test.ts` (`POST /api/auth/logout` revoca token, borra cookies y muestra `/sesion-cerrada`) |
| CA-001-14 | `HttpCotizacionesGateway.test.ts` (reintento tras `POST /api/auth/refresh`) y `FormularioDescripcion.test.tsx` |
| CA-001-15 | `FormularioDescripcion.test.tsx` y `VistaCotizacion.test.tsx` (422 y 429 con `Retry-After`) |
| CA-001-16 | `FormularioDescripcion.test.tsx` (misma `Idempotency-Key` en reintento) y `HttpCotizacionesGateway.test.ts` |
| CA-001-17 | Cookies `httpOnly` cifradas con AES-256-GCM en `src/server/auth/cookies.ts` (sin acceso desde JS) |
| CA-001-18 | `seguridad.test.ts` (`Content-Security-Policy` con nonce, HSTS, `X-Content-Type-Options`, etc.) |
| CA-001-19 | `bff.test.ts` (`POST`/`PUT` con `Origin` ajeno responde 403) |
| CA-001-20 | `bff.test.ts` y `catalogo.test.ts` (5 min de caché para catálogo; `private, no-store` en cotizaciones) |
| CA-001-21 | `npm run test:cobertura` (66/66 pruebas); StrykerJS pendiente en CI Linux |
| Cobertura | Líneas `97.31 %`, Sentencias `97.31 %`, Funciones `96.21 %`, Ramas `92.34 %` (`vitest run --coverage`) |
| Puntaje de mutación | Pendiente corrida completa de StrykerJS en CI Linux (`stryker.config.json` configurado en 90 %) |
