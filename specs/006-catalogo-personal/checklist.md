# Checklist 006: Catálogo personal de precios, materiales y líneas (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido en el back (plan 006 del back, sección 4).
- [x] Las tareas son atómicas y trazables.
- [x] La spec 006 del back está desplegada (PR #27 del backend; 16/16 smoke en la revisión `626bb2b`).

## Criterios específicos de esta spec

- [x] El front no hace aritmética con precios.
- [x] Todas las respuestas del BFF de catálogo son `private, no-store`.
- [x] El ajuste masivo envía `Idempotency-Key` y pide confirmación.
- [x] La tabla es usable con teclado y lector de pantalla.
- [x] Sin desplazamiento horizontal a 375 px.

## Definition of Done (DoD)

- [x] Todas las tareas de `tasks.md` están completas.
- [x] Todos los criterios de aceptación se verificaron.
- [x] `tsc`, ESLint y pruebas en verde.
- [x] Cobertura ≥ 90 % de líneas y ≥ 90 % de ramas.
- [x] Puntaje de mutación ≥ 90 %.
- [x] Playwright y smoke en verde.

## Validación manual en producción

El dueño del proyecto validó el 2026-12-14 el catálogo separado por cuenta. Esta validación acotada no cierra el E2E completo de T-012 ni el smoke autenticado.
