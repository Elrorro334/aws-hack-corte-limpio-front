# Tareas 001: Copiloto de cotización (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Reglas: cada tarea cabe en un commit, referencia requisitos y define su verificación. `[P]` indica que puede hacerse en paralelo con la anterior. El orden va de adentro hacia afuera (shared → domain → application → infrastructure → ui → rutas), siguiendo ADR-0002.

## Fase 0: Base

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Crear la app Next.js con TypeScript, App Router, `src/` y Tailwind CSS en la raíz del repo, conservando la documentación. | NFR-001-02 | `npm run build` correcto. | ☐ |
| T-002 | Crear la estructura `src/modules/cotizaciones/{domain,application,infrastructure,ui}` y `src/shared/{core,infrastructure,ui}`; configurar `eslint-plugin-boundaries` con la regla de dependencia. | P11 | Una importación prohibida de prueba hace fallar `npm run lint`. | ☐ |
| T-003 | Configurar Vitest. [P] | P11 | `npm test` corre. | ☐ |
| T-004 | Fijar modo claro y paleta en Tailwind; componentes base en `shared/ui`. | NFR-001-02, 06 | CA-001-08. | ☐ |
| T-005 | `.env.example` y `shared/infrastructure/config.ts` con lectura validada de `NEXT_PUBLIC_API_BASE_URL`. | NFR-001-01 | Error claro si falta la variable. | ☐ |
| T-006 | Script `npm run tipos` que genera `shared/infrastructure/api/tipos.ts` desde el contrato. | NFR-001-05 | Tipos compilan. | ☐ |
| T-007 | `shared/core/result.ts`. | FR-001-11, 12 | Pruebas unitarias. | ☐ |

## Fase 1: Domain y Application

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-008 | Tipos de dominio, `validarDescripcion`, `formatearMedida`, `formatearMxn`. | FR-001-04, 08, NFR-001-04 | Pruebas unitarias. | ☐ |
| T-009 | Puerto `CotizacionesGateway` y casos de uso `generarBorrador`, `obtenerCotizacion`, `actualizarPartidas`. | FR-001-02, 07, 09 | Pruebas con gateway falso. | ☐ |

## Fase 2: Infrastructure

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-010 | `HttpCotizacionesGateway` con timeout de 20 s, traducción de `Error` y mapeadores DTO ↔ dominio. | FR-001-02, 07, 09, NFR-001-08 | Pruebas con `fetch` simulado (201, 400, 404, 503, timeout). | ☐ |
| T-011 | Composición del módulo en `index.ts`. | P11 | `npm run lint` en verde. | ☐ |

## Fase 3: UI y rutas

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-012 | Layout base con encabezado y contenedor responsivo. | NFR-001-03 | CA-001-09. | ☐ |
| T-013 | `FormularioDescripcion`, hook `useGenerarBorrador` y página `/cotizar`. | FR-001-01, 02, 03, NFR-001-04 | CA-001-01, CA-001-10. | ☐ |
| T-014 | Manejo de errores 400 y 503 con reintento conservando el texto. | FR-001-11, 12 | CA-001-06. | ☐ |
| T-015 | `TablaPartidas`, `ResumenTotales`, hook `useCotizacion` y página `/cotizaciones/[id]`. | FR-001-04, 08, 09 | CA-001-02. | ☐ |
| T-016 | Página de cotización no encontrada. | FR-001-10 | CA-001-05. | ☐ |
| T-017 | Resaltado de partidas `incompleta` y `sin_precio` con `PreguntasAclaratorias`. | FR-001-05, 06 | CA-001-04. | ☐ |
| T-018 | `PartidaEditable` y hook `useActualizarPartidas`. | FR-001-05, 07 | CA-001-03. | ☐ |
| T-019 | Revisión de accesibilidad: etiquetas y contraste. | NFR-001-06 | Revisión con Lighthouse. | ☐ |

## Fase 4: Despliegue

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-020 | Configurar Amplify Hosting en `us-east-2` con la variable del API y registrar el dominio en el backend. | NFR-001-07 | CA-001-11. | ☐ |
| T-021 | Escaneo de secretos y URLs fijas. | NFR-001-01 | CA-001-07. | ☐ |
