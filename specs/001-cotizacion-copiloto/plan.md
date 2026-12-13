# Plan 001: Copiloto de cotización (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Borrador

## 1. Resumen técnico

App Next.js (App Router, TypeScript) con dos rutas: `/cotizar` para capturar la descripción y `/cotizaciones/[id]` para revisar y editar el borrador. Un cliente HTTP tipado a partir del contrato OpenAPI centraliza llamadas, timeout y manejo de errores. Se despliega en Amplify Hosting.

## 2. Diseño por capas

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas | `app/cotizar/page.tsx`, `app/cotizaciones/[id]/page.tsx`, `app/cotizaciones/[id]/not-found.tsx`, `app/layout.tsx` | FR-001-01, 02, 09, 10 |
| Componentes | `FormularioDescripcion`, `TablaPartidas`, `PartidaEditable`, `PreguntasAclaratorias`, `ResumenTotales`, `AvisoError`, `Indicador` | FR-001-03–08, 11, 12 |
| Cliente API | `lib/api/cliente.ts` con `generarBorrador`, `obtenerCotizacion`, `actualizarPartidas`; `AbortController` de 20 s; traducción del esquema `Error` | FR-001-02, 07, 09, NFR-001-01, 08 |
| Tipos | `lib/api/tipos.ts` generado con `openapi-typescript` desde `contracts/openapi.yaml` | NFR-001-05 |
| Estilos | Tailwind con paleta clara definida en la configuración; sin `dark:` | NFR-001-02, 03, 06 |
| Configuración | `.env.example` con `NEXT_PUBLIC_API_BASE_URL=`; variable en Amplify | NFR-001-01, 07 |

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

## 6. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| API sin desplegar cuando se construye la UI | Alto | Desarrollar con respuestas de ejemplo del contrato y cambiar a la URL real al desplegar. |
| Errores de CORS al desplegar en Amplify | Medio | Registrar el dominio de Amplify en `CORS_ORIGINS` del backend antes de la demo. |
| Contrato desincronizado | Medio | Regenerar tipos al copiar el contrato; revisión en checklist. |
| Respuesta lenta del copiloto | Medio | Indicador claro, timeout de 20 s y reintento conservando el texto. |
| Plazo corto | Alto | Priorizar `/cotizar` y vista de solo lectura antes de la edición. |
