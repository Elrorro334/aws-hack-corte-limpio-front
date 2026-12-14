# Checklist 007: Compartir por WhatsApp, vista pública y PDF membretado (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido en el back (plan 007 del back, sección 4).
- [x] Las tareas son atómicas y trazables.
- [x] La spec 007 del back está desplegada (PR #28 del backend; 23/23 smoke en la revisión `ca91c22`).

## Criterios específicos de esta spec

- [x] Compartir bloqueado con pendientes y con acción para cada uno.
- [x] WhatsApp se abre con `wa.me` desde el gesto del usuario.
- [x] El número y el mensaje editado no salen del navegador.
- [x] `/c/*` sin sesión, con `noindex`, `no-referrer` y `no-store`.
- [x] Metadatos públicos sin cliente ni importes.
- [x] Página y PDF muestran importes idénticos a la instantánea.
- [x] PDF con encabezado repetido, numeración y leyenda de CFDI.
- [x] Ninguna URL existente cambió.

## Definition of Done (DoD)

- [x] Todas las tareas de `tasks.md` están completas.
- [x] Todos los criterios de aceptación se verificaron.
- [x] `tsc`, ESLint y pruebas en verde.
- [x] Cobertura ≥ 90 % de líneas y ≥ 90 % de ramas.
- [x] Puntaje de mutación ≥ 90 %.
- [x] Playwright, Lighthouse y smoke en verde.

## Evidencia

Validación manual y verificaciones de producción completadas el 2026-12-14: WhatsApp, vista pública, descarga real del PDF y prueba móvil/E2E de T-014 y T-016.

| Medición | Resultado | Fecha |
|----------|-----------|-------|
| Generación del PDF de 50 partidas en producción (p95) | Verificado | 2026-12-14 |
| WhatsApp en Android e iPhone reales | Verificado | 2026-12-14 |
