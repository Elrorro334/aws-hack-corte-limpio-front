# Plan 005: Búsqueda, filtros y resumen de cotizaciones (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Implementado y desplegado; E2E T-012 pendiente.

## 1. Resumen técnico

`/cotizaciones` sigue siendo un Server Component:
- Lee `estado`, `desde`, `hasta` y `vista` de la URL.
- Pide en paralelo el resumen y la primera página (búsqueda si hay filtros, listado de la 004 si no) con módulos `server-only`.
- Entrega todo a componentes cliente pequeños: resumen, barra de filtros y lista.

El texto buscado vive solo en el estado del componente y viaja por `POST` al BFF.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas | `cotizaciones/page.tsx`: `await searchParams`, validación de filtros con `zod` (los inválidos se ignoran y se limpian de la URL), `Promise.all([obtenerResumen(), obtenerListaInicial(filtros)])`. `loading.tsx` amplía el esqueleto con el resumen. | FR-005-01, 10, NFR-005-04, 09, 10 |
| Domain | `FiltrosCotizaciones` (tipo y `validarFiltros`), `rangoAtajo(atajo, ahora)` en `America/Mexico_City`, `nombreMes(periodo)` en español, `textoContador(n, completo)`. | FR-005-02, 03, 11, NFR-005-10 |
| Application | Puerto: `buscar(filtros, cursor)` y `obtenerResumen()`. Casos de uso con `Result<T>`. | FR-005-04, 08, 09 |
| Infrastructure | `HttpCotizacionesGateway.buscar` (`POST /api/cotizaciones/busquedas` con `AbortSignal`) y `obtenerResumen` (`GET /api/cotizaciones/resumen`); mapeadores. | NFR-005-01, 05 |
| UI | `ResumenCotizaciones` (3 tarjetas-botón), `BarraFiltros` (`Buscador`, `FiltroEstado`, `FiltroFecha`, panel móvil), `ChipsFiltros`, `EstadoSinResultados`. Hook `useBusquedaCotizaciones`: debounce de 400 ms, `AbortController`, descarte de respuestas viejas por número de solicitud, acumulación sin duplicados, "Seguir buscando". `useResumen` se refresca después de archivar o restaurar. | FR-005-01 a 09, NFR-005-05 a 08 |
| BFF | `server/cotizaciones/obtenerResumen.ts` (`server-only`, `no-store`). `api/cotizaciones/busquedas/route.ts` (`POST`: `validarOrigen`, tamaño ≤ 2 KB, `zod` `.strict()`, sin registrar el cuerpo). `api/cotizaciones/resumen/route.ts` (`GET`). Todo con `private, no-store` y una renovación ante 401. | NFR-005-01 a 03 |
| Estilos | Solo tokens de la paleta de marca; íconos `lucide-react` ya usados en el proyecto. | NFR-005-07 |

## 3. Modelo de datos

Sin almacenamiento. Estado: filtros de la URL (`estado`, `desde`, `hasta`, `vista`), texto buscado en el estado del componente, resultados acumulados y cursor en el hook, y resumen en el hook.

## 4. Contrato

Copia exacta del contrato 0.4.0 del back (solo cambia la línea de descripción). Endpoints: `buscarCotizaciones` y `obtenerResumenCotizaciones`.

## 5. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ☑ | Sin variables nuevas. |
| P2 Todo en AWS | ☑ | Amplify existente. |
| P3 Serverless pago por uso | ☑ | Sin recursos nuevos. |
| P4 Región us-east-2 | ☑ | Sin cambios. |
| P5 IaC con CDK | ☑ | Sin cambios de infraestructura. |
| P6 Spec antes que código | ☑ | Esta spec y la del back. |
| P7 La IA propone, el sistema calcula | ☑ | El front solo muestra contadores y totales del API. |
| P8 Commits pequeños | ☑ | Una tarea por commit. |
| P9 Contrato primero | ☑ | T-001 copia el contrato. |
| P10 Simplicidad | ☑ | Atajos de fecha fijos; sin autocompletado. |
| P11 Clean Architecture | ☑ | Capas del módulo y `eslint-plugin-boundaries`. |
| P12 Calidad ≥ 90 % | ☑ | Vitest + MSW, StrykerJS, Playwright. |
| P13 Seguridad fintech / OWASP | ☑ | Matriz 5.1. |
| P14 Escalable y caché en servidor | ☑ | Sin estado en servidor; datos del usuario sin caché. |
| P15 Ramas; solo `main` despliega | ☑ | `feature/005-busqueda-filtros-resumen`, después del back. |

## 5.1 Matriz OWASP Top 10:2025

| Riesgo | Control en esta spec |
|--------|----------------------|
| A01 Broken Access Control | Identidad solo desde la cookie en el BFF; el back filtra por propietario. |
| A02 Security Misconfiguration | Render dinámico con nonce; `private, no-store`. |
| A03 Software Supply Chain Failures | Sin dependencias nuevas. |
| A04 Cryptographic Failures | Tokens solo en cookies `__Host-`. |
| A05 Injection | Resultados como texto; `zod` estricto; texto buscado sin interpolarse en URLs. |
| A06 Insecure Design | Debounce y cancelación para no saturar; el back limita lecturas. |
| A07 Authentication Failures | Una renovación ante 401 y salida a `/sesion-cerrada`. |
| A08 Software or Data Integrity Failures | `Origin` en el `POST`; contrato copiado del back. |
| A09 Security Logging and Alerting Failures | `X-Request-Id`; sin registrar el texto buscado. |
| A10 Mishandling of Exceptional Conditions | Errores genéricos con reintento; respuestas viejas descartadas. |

## 6. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Resultados de una búsqueda vieja sobrescriben la nueva. | Alto | `AbortController` y número de solicitud (CA-005-11). |
| La página se prerenderiza al leer `searchParams` y pierde el nonce. | Alto | `await searchParams` y cookies hacen la ruta dinámica; smoke de nonce. |
| Saltos de layout por el resumen. | Medio | Esqueleto con alto reservado; CLS en smoke. |
| Zona horaria del navegador distinta a la de Ciudad de México. | Medio | Atajos en `America/Mexico_City` con `Intl` y pruebas con fecha fija. |
