# Checklist 001: Copiloto de cotización (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check; la excepción de P5 está registrada en ADR-0001.
- [x] La copia del contrato `contracts/openapi.yaml` está sincronizada con el backend (v0.2.1).
- [x] Las tareas son atómicas y trazables.
- [x] URL del API desplegado disponible (`https://x53zup7yw2.execute-api.us-east-2.amazonaws.com/api/`, `GET /v1/salud` responde `200`).

## Criterios específicos de esta spec

- [x] `npm run lint` pasa con las reglas de `eslint-plugin-boundaries`.
- [x] Solo `infrastructure` usa `fetch` y los tipos generados del contrato (en cliente; `src/server` en BFF).
- [x] No hay variantes `dark:` ni detección de tema.
- [x] El cliente no calcula precios ni totales.
- [x] Ninguna URL del API está fija en el código y nada sensible usa `NEXT_PUBLIC_`.
- [x] Ningún token es accesible desde JavaScript del navegador.
- [x] Solo `src/server` habla con el backend.
- [x] Los tipos se generan desde el contrato vigente.
- [x] El dominio de Amplify está en `CORS_ORIGINS` del backend (`GET .../api/v1/salud` con `Origin: https://main.d1de0zouhttl5x.amplifyapp.com` devuelve `Access-Control-Allow-Origin: https://main.d1de0zouhttl5x.amplifyapp.com`).

## Definition of Done (DoD)

- [x] Todas las tareas de `tasks.md` están completas (`T-001` a `T-031`).
- [x] CA-001-01 a CA-001-21 verificados con pruebas unitarias, integración MSW, despliegue en Amplify y smoke Playwright en producción.
- [x] `npm run build` y `npm run lint` sin errores.
- [x] Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias (`99.77 %` líneas/sentencias, `98.75 %` ramas, `100 %` funciones en [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338)).
- [x] Puntaje de mutación ≥ 90 % (`92.00 %` en StrykerJS CI Linux, `1758` mutantes eliminados, job `151281627899` de [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338)).
- [x] Pruebas de integración (MSW) y de smoke (Playwright + axe contra Amplify) en verde (`4 passed` en job `151286562684` de [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338)).
- [x] Matriz OWASP verificada en código y escaneos en verde: `npm audit --omit=dev` (`0` vulnerabilidades), SBOM (`sbom-front`, Artifact ID `16702747482`), `gitleaks` (job `151281627912`) y `CodeQL` ([run 49177287337](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287337)).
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
| CA-001-09 | `overflow-x-hidden` y grillas responsivas; verificado en producción a `360 px` (`mobile-360`, cero desbordamiento y cero violaciones axe) en [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338) job `151286562684` (`4 passed`). |
| CA-001-10 | `FormularioDescripcion.test.tsx` (`CA_001_10_ValidaDescripcionVaciaYExcedidaDe2000Caracteres`) |
| CA-001-11 | Desplegado en AWS Amplify Hosting `us-east-2` (`appId: d1de0zouhttl5x`, única rama `main`, `enableAutoBuild: false`, `enablePullRequestPreview: false`, `https://main.d1de0zouhttl5x.amplifyapp.com`, variables solo de servidor) y verificado en [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338). |
| CA-001-12 | `seguridad.test.ts` (redirect a `/api/auth/login?returnTo=...`) y `auth.test.ts` (PKCE + callback) |
| CA-001-13 | `auth.test.ts` (`POST /api/auth/logout` revoca token, borra cookies y muestra `/sesion-cerrada`) |
| CA-001-14 | `HttpCotizacionesGateway.test.ts` (reintento tras `POST /api/auth/refresh`) y `FormularioDescripcion.test.tsx` |
| CA-001-15 | `FormularioDescripcion.test.tsx` y `VistaCotizacion.test.tsx` (422 y 429 con `Retry-After`) |
| CA-001-16 | `FormularioDescripcion.test.tsx` (misma `Idempotency-Key` en reintento) y `HttpCotizacionesGateway.test.ts` |
| CA-001-17 | Cookies `httpOnly` cifradas con AES-256-GCM en `src/server/auth/cookies.ts` (sin acceso desde JS) |
| CA-001-18 | `seguridad.test.ts` (`Content-Security-Policy` con nonce, HSTS, `X-Content-Type-Options`, etc.) |
| CA-001-19 | `bff.test.ts` (`POST`/`PUT` con `Origin` ajeno responde 403) |
| CA-001-20 | `bff.test.ts` y `catalogo.test.ts` (5 min de caché para catálogo; `private, no-store` en cotizaciones) |
| CA-001-21 | [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338): `115/115` pruebas (cobertura ≥ 90 %), StrykerJS `92.00 %` (job `151281627899`) y smoke Playwright `4 passed` (job `151286562684`). |
| Cobertura | Líneas `99.77 %`, Sentencias `99.77 %`, Funciones `100 %`, Ramas `98.75 %` ([run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338), job `151281627571`). |
| Puntaje de mutación | `92.00 %` (`1758` mutantes eliminados, umbral `90 %`, [run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338), job `151281627899`). |
