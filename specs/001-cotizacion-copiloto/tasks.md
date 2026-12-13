# Tareas 001: Copiloto de cotización (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Estados: ✅ hecha · 🟡 parcial (ver notas al final) · ☐ pendiente.

Reglas: cada tarea cabe en un commit, referencia requisitos y define su verificación. `[P]` indica que puede hacerse en paralelo con la anterior. El orden va de adentro hacia afuera (shared → domain → application → infrastructure → ui → rutas), siguiendo ADR-0002. Cada tarea de código incluye sus pruebas en el mismo commit y no se cierra si baja la cobertura o el puntaje de mutación de 90 % (ADR-0004).

## Fase 0: Base

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Crear la app Next.js con TypeScript, App Router, `src/` y Tailwind CSS en la raíz del repo, conservando la documentación. | NFR-001-02 | `npm run build` correcto. | ✅ |
| T-002 | Crear la estructura `src/modules/cotizaciones/{domain,application,infrastructure,ui}` y `src/shared/{core,infrastructure,ui}`; configurar `eslint-plugin-boundaries` con la regla de dependencia. | P11 | Una importación prohibida de prueba hace fallar `npm run lint`. | ✅ |
| T-003 | Configurar Vitest (v8, umbral 90 %), Testing Library, MSW, StrykerJS (corte 90 %), Playwright y `npm run calidad`. [P] | NFR-T-01, NFR-T-02, NFR-T-03 | `npm run calidad` corre y falla bajo 90 %. | ✅ |
| T-004 | Fijar modo claro y paleta en Tailwind; componentes base en `shared/ui`. | NFR-001-02, 06 | CA-001-08. | ✅ |
| T-005 | `.env.example` y `shared/infrastructure/config.ts` con variables validadas, separando servidor (`API_BASE_URL`, Cognito, llave de cookies) y públicas. | NFR-001-01 | Error claro si falta una variable. | ✅ |
| T-006 | Script `npm run tipos` que genera `shared/infrastructure/api/tipos.ts` desde el contrato. | NFR-001-05 | Tipos compilan. | ✅ |
| T-007 | `shared/core/result.ts`. | FR-001-11, 12 | Pruebas unitarias. | ✅ |

## Fase 1: Domain y Application

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-008 | Tipos de dominio, `validarDescripcion`, `formatearMedida`, `formatearMxn`. | FR-001-04, 08, NFR-001-04 | Pruebas unitarias. | ✅ |
| T-009 | Puerto `CotizacionesGateway` y casos de uso `generarBorrador`, `obtenerCotizacion`, `actualizarPartidas`. | FR-001-02, 07, 09 | Pruebas con gateway falso. | ✅ |

## Fase 2: Infrastructure

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-010 | `HttpCotizacionesGateway` hacia `/api/*` con timeout de 20 s, `Idempotency-Key`, traducción de `Error` y mapeadores DTO ↔ dominio. | FR-001-02, 07, 09, 18, NFR-001-08 | Pruebas con MSW (201, 400, 401, 404, 422, 429, 503, timeout). | ✅ |
| T-011 | Composición del módulo en `index.ts`. | P11 | `npm run lint` en verde. | ✅ |

## Fase 2b: BFF y seguridad

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-022 | `middleware.ts` con CSP por nonce, encabezados de seguridad y protección de rutas privadas. | NFR-001-10, FR-001-13 | CA-001-18 y CA-001-12 en integración. | ✅ |
| T-023 | `src/server/auth`: OIDC con PKCE contra Cognito, sesión en cookies `__Host-` cifradas, renovación y revocación; route handlers `api/auth/*`. | FR-001-13, 14, 15, NFR-001-09 | CA-001-12, 13, 14, 17. | ✅ |
| T-024 | `src/server/api/clienteBackend.ts` con Bearer, `X-Request-Id` y tipos generados. | NFR-001-01 | Pruebas con MSW. | ✅ |
| T-025 | Route handlers `api/catalogo` y `api/cotizaciones/**` con validación de `Origin` y `no-store`. | NFR-001-11, 12 | CA-001-19, CA-001-20. | ✅ |
| T-026 | `src/server/cache/catalogo.ts` con revalidación de 5 minutos. | NFR-001-12 | CA-001-20. | ✅ |
| T-027 | `eslint-plugin-security` y regla que impide importar `src/server` desde el cliente. | NFR-T-06, NFR-T-10 | `npm run lint` falla con una importación prohibida. | ✅ |

## Fase 3: UI y rutas

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-012 | Layout base con encabezado y contenedor responsivo. | NFR-001-03 | CA-001-09. | ✅ |
| T-013 | `FormularioDescripcion`, hook `useGenerarBorrador` y página `/cotizar`. | FR-001-01, 02, 03, NFR-001-04 | CA-001-01, CA-001-10. | ✅ |
| T-014 | Manejo de errores 400 y 503 con reintento conservando el texto. | FR-001-11, 12 | CA-001-06. | ✅ |
| T-015 | `TablaPartidas`, `ResumenTotales`, hook `useCotizacion` y página `/cotizaciones/[id]`. | FR-001-04, 08, 09 | CA-001-02. | ✅ |
| T-016 | Página de cotización no encontrada. | FR-001-10 | CA-001-05. | ✅ |
| T-017 | Resaltado de partidas `incompleta` y `sin_precio` con `PreguntasAclaratorias`. | FR-001-05, 06 | CA-001-04. | ✅ |
| T-018 | `PartidaEditable` y hook `useActualizarPartidas`. | FR-001-05, 07 | CA-001-03. | ✅ |
| T-019 | Revisión de accesibilidad: etiquetas y contraste. | NFR-001-06 | axe con Playwright sin violaciones. | 🟡 |
| T-028 | Manejo de 401 con renovación, 422 y 429 con `Retry-After`, y botón de cerrar sesión. | FR-001-14, 15, 16, 17 | CA-001-14, CA-001-15. | ✅ |

## Fase 4: Despliegue

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-020 | Configurar Amplify Hosting en `us-east-2` conectado solo a `main` (sin auto-detección de ramas ni vistas previas), con las variables de servidor, y registrar el dominio en el backend. | NFR-001-07 | CA-001-11. | ☐ |
| T-021 | Escaneo de secretos y URLs fijas. | NFR-001-01 | CA-001-07. | ✅ |
| T-029 | Pruebas de smoke con Playwright contra Amplify: carga, redirección a inicio de sesión y encabezados. | NFR-T-03 | Smoke en verde tras el despliegue. | ☐ |
| T-030 | `npm audit`, SBOM, gitleaks y CodeQL en CI. | NFR-T-09, NFR-T-10 | Pipeline en verde. | 🟡 |
| T-031 | Ejecutar `npm run calidad` completo y registrar cobertura y mutación en `checklist.md`. | NFR-T-01, NFR-T-02 | CA-001-21. | 🟡 |

## Notas de avance (2026-12-13)

- T-019: etiquetas HTML, contraste claro WCAG AA, botones ≥ 44 px y spec axe en `tests/smoke/cotizador.spec.ts` listos; falta instalar navegador Chromium (`npx playwright install chromium`) y correr contra el servidor levantado.
- T-020 y T-029: infraestructura declarada con AWS CDK en C# (`infra/CorteLimpio.Front.Infra/CorteLimpioFrontStack.cs`, `3/3` pruebas en `tests/CorteLimpio.Front.Infra.Tests` y `cdk synth` en verde) y desplegada en `us-east-2` (`AmplifyAppId = d1de0zouhttl5x`, `AmplifyUrl = https://main.d1de0zouhttl5x.amplifyapp.com`, webhook `f3083a22-d78d-4a38-bfd4-d7da4237bad5`, `EnableAutoBuild = false`); `amplify.yml` y `.github/workflows/despliegue.yml` listos. Falta registrar `AMPLIFY_DEPLOY_WEBHOOK` + `SMOKE_BASE_URL` en el entorno `produccion` de GitHub y actualizar en `CorteLimpioFrontStack` los parámetros `ApiBaseUrl` y `Cognito*` cuando el backend despliegue su stack.
- T-030: workflows separados en `.github/workflows/ci.yml` (todas las ramas y PRs: `lint`, `tipos`, `tsc`, cobertura, `npm audit`, `build`, SBOM, `gitleaks`, pruebas/síntesis CDK y StrykerJS en PR a `main` / `main`), `codeql.yml` y `despliegue.yml`; pendiente ejecutarlos en GitHub Actions.
- T-031: `npm run lint` (0 errores/advertencias), `npx tsc --noEmit`, `npm run tipos`, `npm run build` y `npm run test:cobertura` (66/66 pruebas; 97.31 % líneas/sentencias, 92.34 % ramas, 96.21 % funciones) en verde tras alinear con contrato 0.2.1 (OpenAPI 0.2.1, `409 IDEMPOTENCIA_EN_CONFLICTO`, validación BFF de `Idempotency-Key` y 16 KB, `429` sin `Retry-After` en 5 s, scopes `openid email profile` y cookie de 7 días para refresh). StrykerJS quedó configurado (`stryker.config.json`) pero su corrida completa se canceló por duración prolongada en Windows (queda pendiente en CI Linux).
