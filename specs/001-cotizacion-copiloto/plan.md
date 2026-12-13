# Plan 001: Copiloto de cotización (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Borrador

## 1. Resumen técnico

App Next.js (App Router, TypeScript) en Clean Architecture por módulo (ADR-0002) con dos rutas: `/cotizar` para capturar la descripción y `/cotizaciones/[id]` para revisar y editar el borrador. Las llamadas al API viven en un gateway de infraestructura tipado desde el contrato OpenAPI, detrás de casos de uso. Se despliega en Amplify Hosting.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

Módulo `cotizaciones` en `src/modules/cotizaciones/`. Regla de dependencia: `app` → `ui` → `application` → `domain`, e `infrastructure` → `application`.

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas (`src/app/`) | `layout.tsx`, `cotizar/page.tsx`, `cotizaciones/[id]/page.tsx`, `cotizaciones/[id]/not-found.tsx`. Solo componen la UI del módulo. | FR-001-01, 02, 09, 10 |
| Domain | `Cotizacion`, `Partida`, `EstadoPartida`, `Totales`; `validarDescripcion` (1 a 2000 caracteres); `formatearMedida` (mm a m con 2 decimales) y `formatearMxn`. | FR-001-04, 08, NFR-001-04 |
| Application | Puerto `CotizacionesGateway`; casos de uso `generarBorrador`, `obtenerCotizacion`, `actualizarPartidas`, que devuelven `Result<T>`. | FR-001-02, 07, 09, 11, 12 |
| Infrastructure | `HttpCotizacionesGateway` (fetch con `AbortController` de 20 s, traducción del esquema `Error`), mapeadores DTO ↔ dominio. | FR-001-02, 07, 09, NFR-001-01, 05, 08 |
| UI | `FormularioDescripcion`, `TablaPartidas`, `PartidaEditable`, `PreguntasAclaratorias`, `ResumenTotales`, `AvisoError`; hooks `useGenerarBorrador`, `useCotizacion`, `useActualizarPartidas`. | FR-001-03–08, 11, 12 |
| Composición | `src/modules/cotizaciones/index.ts` crea los casos de uso con `HttpCotizacionesGateway` y exporta solo la UI y los tipos públicos. | P11 |
| Shared | `shared/core/result.ts`; `shared/infrastructure/config.ts` (lectura validada de `NEXT_PUBLIC_API_BASE_URL`), `shared/infrastructure/api/tipos.ts` (generado con `openapi-typescript`), `shared/infrastructure/http.ts`; `shared/ui/` (botón, campo, tarjeta, indicador con Tailwind claro). | NFR-001-01, 02, 03, 05, 06 |
| Calidad | ESLint con `eslint-plugin-boundaries` para la regla de dependencia; Vitest para domain, application e infrastructure con gateways y `fetch` simulados. | P11 |

## 3. Modelo de datos

No hay persistencia en el cliente. El estado de la cotización es la respuesta del API; las ediciones locales se mantienen en estado de React hasta guardar.

## 4. Contrato

[contracts/openapi.yaml](contracts/openapi.yaml) versión 0.1.0, copia del backend. Cambios solo copiando desde el backend.

## 5. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ✅ | Solo `NEXT_PUBLIC_API_BASE_URL`, que no es secreto; `.env*` ignorado. |
| P2 Todo en AWS | ✅ | Amplify Hosting. |
| P3 Serverless pago por uso | ✅ | Amplify cobra por build y tráfico. |
| P4 Región us-east-2 | ✅ | App de Amplify creada en `us-east-2`. |
| P5 IaC con CDK | ⚠️ | Amplify Hosting se conecta desde consola en el MVP; se puede migrar a CDK si hay tiempo. Excepción registrada en ADR-0001. |
| P6 Spec antes que código | ✅ | Esta spec y plan preceden a las tareas. |
| P7 La IA propone, el sistema calcula | ✅ | El cliente solo muestra importes del API. |
| P8 Commits pequeños | ✅ | Una tarea por commit. |
| P9 Contrato primero | ✅ | Tipos generados del contrato. |
| P10 Simplicidad | ✅ | Dos rutas, sin estado global ni autenticación. |
| P11 Clean Architecture | ✅ | Módulo con capas `domain`, `application`, `infrastructure`, `ui`; regla verificada con `eslint-plugin-boundaries`. |

## 6. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| API sin desplegar cuando se construye la UI | Alto | Desarrollar con respuestas de ejemplo del contrato y cambiar a la URL real al desplegar. |
| Errores de CORS al desplegar en Amplify | Medio | Registrar el dominio de Amplify en `CORS_ORIGINS` del backend antes de la demo. |
| Contrato desincronizado | Medio | Regenerar tipos al copiar el contrato; revisión en checklist. |
| Respuesta lenta del copiloto | Medio | Indicador claro, timeout de 20 s y reintento conservando el texto. |
| Plazo corto | Alto | Priorizar `/cotizar` y vista de solo lectura antes de la edición. |
