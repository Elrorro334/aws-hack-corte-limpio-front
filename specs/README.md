# Índice maestro de especificaciones (frontend)

Desarrollo guiado por especificaciones (SDD). Cada funcionalidad vive en `specs/NNN-slug/` con `spec.md`, `plan.md`, `tasks.md`, `checklist.md` y, si consume HTTP, la copia de `contracts/openapi.yaml`. La numeración es compartida con el backend: la spec `NNN` de ambos repos describe la misma funcionalidad desde cada lado.

## Cómo crear una spec nueva

1. Copia las cuatro plantillas de `_templates/` a `specs/NNN-slug/` usando el mismo número que en el backend.
2. Redacta los requisitos con sintaxis EARS usando "DEBERÁ" e IDs `FR-NNN-nn` y `NFR-NNN-nn`.
3. Registra los requisitos en [requirements.md](requirements.md) y la spec en la tabla de abajo.
4. Completa el Constitution Check del plan antes de crear tareas.

## Especificaciones

| ID | Spec | Estado | Contrato |
|----|------|--------|----------|
| 001 | [Copiloto de cotización (interfaz)](001-cotizacion-copiloto/spec.md) | Borrador | [openapi.yaml](001-cotizacion-copiloto/contracts/openapi.yaml) (copia v0.2.0) |
| 002 | Base de conocimiento de manuales técnicos (RAG) | Pendiente: la spec del backend está en borrador; la de interfaz se crea al aprobarla | Contrato 0.5.0 pendiente |
| 004 | [Mis cotizaciones (gestor e historial por usuario)](004-mis-cotizaciones/spec.md) | Borrador | Copia del contrato 0.3.0 (pendiente, T-001) |
| 005 | [Búsqueda, filtros y resumen de cotizaciones](005-busqueda-filtros-resumen/spec.md) | Borrador, después de la 004 | Copia del contrato 0.4.0 (pendiente, T-001) |

## Candidatas futuras (sin spec todavía)

- Multi-taller con roles (el inicio de sesión base ya está en la spec 001).
- Exportación a PDF y envío al cliente.
- Administración del catálogo de precios.
