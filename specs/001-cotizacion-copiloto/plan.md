# Plan 001: Copiloto de cotización (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Implementado y verificado (2026-12-14). El plan describe la entrega inicial; el contrato acumulado vigente es 0.8.0.

## 1. Resumen técnico

App Next.js (App Router, TypeScript) en Clean Architecture por módulo (ADR-0002) con dos rutas: `/cotizar` para capturar la descripción y `/cotizaciones/[id]` para revisar y editar el borrador. El navegador llama a un BFF propio (`/api/*`) a través de un gateway de infraestructura; el BFF en `src/server` maneja la sesión de Cognito en cookies httpOnly, cachea el catálogo y llama al backend tipado desde el contrato OpenAPI (ADR-0003). Se despliega en Amplify Hosting.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

Módulo `cotizaciones` en `src/modules/cotizaciones/`. Regla de dependencia: `app` → `ui` → `application` → `domain`, e `infrastructure` → `application`.

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas (`src/app/`) | `layout.tsx`, `cotizar/page.tsx`, `cotizaciones/[id]/page.tsx`, `cotizaciones/[id]/not-found.tsx`. Solo componen la UI del módulo. | FR-001-01, 02, 09, 10 |
| Domain | `Cotizacion`, `Partida`, `EstadoPartida`, `Totales`; `validarDescripcion` (1 a 2000 caracteres); `formatearMedida` (mm a m con 2 decimales) y `formatearMxn`. | FR-001-04, 08, NFR-001-04 |
| Application | Puerto `CotizacionesGateway`; casos de uso `generarBorrador`, `obtenerCotizacion`, `actualizarPartidas`, que devuelven `Result<T>`. | FR-001-02, 07, 09, 11, 12 |
| Infrastructure | `HttpCotizacionesGateway` hacia `/api/*` del mismo origen (fetch con `AbortController` de 20 s, `Idempotency-Key`, traducción del esquema `Error`), mapeadores DTO ↔ dominio. | FR-001-02, 07, 09, NFR-001-01, 05, 08 |
| UI | `FormularioDescripcion`, `TablaPartidas`, `PartidaEditable`, `PreguntasAclaratorias`, `ResumenTotales`, `AvisoError`; hooks `useGenerarBorrador`, `useCotizacion`, `useActualizarPartidas`. | FR-001-03–08, 11, 12 |
| Composición | `src/modules/cotizaciones/index.ts` crea los casos de uso con `HttpCotizacionesGateway` y exporta solo la UI y los tipos públicos. | P11 |
| BFF (`src/server`, `src/app/api`) | `auth/` (OIDC con PKCE, sesión en cookies `__Host-` cifradas, renovación y revocación), `api/clienteBackend.ts` (Bearer, `X-Request-Id`, tipos generados), `cache/catalogo.ts` (5 min, etiqueta `catalogo`), `seguridad/` (validación de `Origin`). Route handlers `api/auth/*`, `api/catalogo`, `api/cotizaciones/**`. `middleware.ts` con CSP por nonce, encabezados y protección de rutas. | FR-001-13–18, NFR-001-01, 09–12 |
| Shared | `shared/core/result.ts`; `shared/infrastructure/config.ts` (variables validadas con `zod`, separadas en públicas y de servidor), `shared/infrastructure/api/tipos.ts` (generado con `openapi-typescript`, uso exclusivo del BFF), `shared/infrastructure/http.ts`; `shared/ui/` (botón, campo, tarjeta, indicador con Tailwind claro). | NFR-001-01, 02, 03, 05, 06 |
| Calidad | ESLint con `eslint-plugin-boundaries` y `eslint-plugin-security`; Vitest + Testing Library + MSW con umbral de 90 %; StrykerJS con corte en 90 %; Playwright para smoke y accesibilidad (ADR-0004). | P11, P12 |

## 3. Modelo de datos

No hay persistencia en el cliente. El estado de la cotización es la respuesta del API; las ediciones locales se mantienen en estado de React hasta guardar.

## 4. Contrato

[contracts/openapi.yaml](contracts/openapi.yaml) versión 0.1.0, copia del backend. Cambios solo copiando desde el backend.

## 5. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ✅ | Variables de servidor en Amplify; llave de cookies como secreto del entorno; `.env*` ignorado. |
| P2 Todo en AWS | ✅ | Amplify Hosting. |
| P3 Serverless pago por uso | ✅ | Amplify cobra por build y tráfico. |
| P4 Región us-east-2 | ✅ | App de Amplify creada en `us-east-2`. |
| P5 IaC con CDK | ⚠️ | Amplify Hosting se conecta desde consola en el MVP; se puede migrar a CDK si hay tiempo. Excepción registrada en ADR-0001. |
| P6 Spec antes que código | ✅ | Esta spec y plan preceden a las tareas. |
| P7 La IA propone, el sistema calcula | ✅ | El cliente solo muestra importes del API. |
| P8 Commits pequeños | ✅ | Una tarea por commit. |
| P9 Contrato primero | ✅ | Tipos generados del contrato. |
| P10 Simplicidad | ✅ | Dos rutas, sin estado global ni autenticación. |
| P11 Clean Architecture | ✅ | Módulo con capas `domain`, `application`, `infrastructure`, `ui` y BFF en `src/server`; regla verificada con `eslint-plugin-boundaries`. |
| P12 Calidad ≥ 90 % | ✅ | Umbrales en Vitest y StrykerJS; smoke con Playwright (ADR-0004). |
| P13 Seguridad fintech | ✅ | BFF sin tokens en el navegador, CSP con nonce, matriz OWASP en 5.1 (ADR-0003). |
| P14 Escalable y caché | ✅ | SSR sin estado en Amplify; catálogo cacheado en el BFF; datos de usuario con `no-store`. |

## 5.1 Matriz OWASP Top 10:2025

| Riesgo | Control en esta spec |
|--------|----------------------|
| A01 Broken Access Control | Middleware que exige sesión en rutas privadas (FR-001-13); el backend vuelve a autorizar por propietario. |
| A02 Security Misconfiguration | CSP con nonce y encabezados (NFR-001-10); sin source maps públicos. |
| A03 Software Supply Chain Failures | `npm ci` con lockfile, `npm audit`, SBOM. |
| A04 Cryptographic Failures | Cookies `__Host-` cifradas, HTTPS obligatorio. |
| A05 Injection | Sin HTML crudo, validación de formularios, CSP. |
| A06 Insecure Design | BFF (NFR-001-01, 09); el cliente no calcula precios. |
| A07 Authentication Failures | PKCE, MFA en Cognito, renovación y revocación en servidor (FR-001-14, 15). |
| A08 Software or Data Integrity Failures | Sin scripts de terceros; `Idempotency-Key` (FR-001-18). |
| A09 Security Logging and Alerting Failures | Logs estructurados del BFF con `X-Request-Id`, sin datos personales. |
| A10 Mishandling of Exceptional Conditions | Error boundaries, mensajes genéricos, timeouts (NFR-001-08). |

## 6. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| API sin desplegar cuando se construye la UI | Alto | Desarrollar con respuestas de ejemplo del contrato y cambiar a la URL real al desplegar. |
| Errores de CORS al desplegar en Amplify | Medio | Registrar el dominio de Amplify en `CORS_ORIGINS` del backend antes de la demo. |
| Contrato desincronizado | Medio | Regenerar tipos al copiar el contrato; revisión en checklist. |
| Respuesta lenta del copiloto | Medio | Indicador claro, timeout de 20 s y reintento conservando el texto. |
| Plazo corto | Alto | Priorizar `/cotizar` y vista de solo lectura antes de la edición. |
| Complejidad del flujo OIDC en el BFF | Alto | Usar una librería OIDC probada (`openid-client`) en `src/server/auth` y pruebas de integración del flujo con MSW. |
| Umbral de mutación del 90 % | Medio | Pruebas escritas junto con cada tarea; Stryker por módulo durante el desarrollo. |
