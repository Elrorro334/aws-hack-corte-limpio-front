# Tareas 005: Búsqueda, filtros y resumen de cotizaciones (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Reglas: una tarea es atómica (cabe en un commit), referencia al menos un requisito y define su verificación. TDD en cada tarea: primero la prueba que falla, luego el código mínimo y al final el refactor.

Rama: `feature/005-busqueda-filtros-resumen` desde `main` con la spec 004 del front integrada. Solo `main` despliega. Ningún commit lleva coautoría ni menciones a herramientas de IA. **El PR se integra solo después del despliegue en verde del back 005.**

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Copiar el contrato 0.4.0 del back y regenerar `tipos.ts`. | P9 | `diff` contra el back muestra solo la línea de descripción; `tsc` en verde. | ☑ |
| T-002 | Dominio: `validarFiltros`, `rangoAtajo`, `nombreMes`, `textoContador`. | FR-005-02, 03, 11, NFR-005-10 | Pruebas con fecha fija en CDMX: este mes, mes pasado en enero, últimos 90 días, rango inválido, más de 366 días, `hasta` futuro. | ☑ |
| T-003 | Gateway y casos de uso `buscar` y `obtenerResumen`. | FR-005-04, 08, 09, NFR-005-05 | MSW: cuerpo correcto; `AbortSignal` propagado; traducción de errores. | ☑ |
| T-004 | BFF `POST /api/cotizaciones/busquedas`. | NFR-005-01 a 03 | Pruebas: CA-005-10 sin llamar al back; `private, no-store`; el logger no recibe el cuerpo. | ☐ |
| T-005 | BFF `GET /api/cotizaciones/resumen` y `obtenerResumen` `server-only`. | NFR-005-03, 04 | Pruebas: `no-store`; renovación ante 401; redirección a `/sesion-cerrada`. | ☐ |
| T-006 | UI `ResumenCotizaciones` con tarjetas-botón. | FR-005-01 a 03, NFR-005-06, 07 | Testing Library: CA-005-01, CA-005-02, CA-005-03; nombres accesibles; tokens de marca. | ☐ |
| T-007 | UI `BarraFiltros`, `ChipsFiltros`, `EstadoSinResultados` y `useBusquedaCotizaciones`. | FR-005-04 a 08, 11, NFR-005-02, 05, 06, 08 | Testing Library + MSW: CA-005-04 a CA-005-06, CA-005-09, CA-005-11 (respuestas desordenadas); debounce con temporizador falso; el texto no aparece en `window.location`. | ☐ |
| T-008 | Página `/cotizaciones` con `Promise.all`, filtros desde la URL, refresco del resumen al archivar o restaurar, y esqueleto del resumen. | FR-005-09, 10, NFR-005-04, 09 | Pruebas: CA-005-07, CA-005-08; filtros inválidos en la URL se ignoran. | ☐ |
| T-009 | Revisión del diff: sin `dangerouslySetInnerHTML`, `force-static`, `generateStaticParams`, `revalidate`, `unstable_cache`, `localStorage` ni `sessionStorage`; `paleta.test.ts` en verde. | NFR-005-02, 03, 07 | `grep` documentado en `checklist.md`. | ☐ |
| T-010 | Smoke Playwright: nonce y cero violaciones de CSP en `/cotizaciones?estado=completas`; axe con panel abierto y cerrado; 360 px; CLS menor a 0.1; BFF sin sesión → 401 y `POST` con `Origin` ajeno → 403. | CA-005-12 a CA-005-14 | Smoke en verde contra producción. | ☐ |
| T-011 | `npm run calidad` (StrykerJS local solo de lo cambiado), PR y merge después del back. | NFR-T-01 a 03 | CI y despliegue en verde. Un fallo externo se relanza sin tocar scripts ni umbrales. | ☐ |
| T-012 | Punta a punta en producción con el back 005 y dos cuentas reales. | CA-005-01 a 14 | Capturas redactadas en `checklist.md`. | ☐ |
| T-013 | `specs/requirements.md`, `memory.md` y `README.md`. | Todos | Estados según evidencia. | ☐ |
