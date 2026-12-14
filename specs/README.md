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
| 001 | [Copiloto de cotización (interfaz)](001-cotizacion-copiloto/spec.md) | Desplegada | Incluida en 0.8.0 |
| 002 | Base de conocimiento de manuales técnicos (RAG) | Borrador en el backend; sin spec de interfaz | Versión por asignar al aprobar |
| 004 | [Mis cotizaciones (gestor e historial por usuario)](004-mis-cotizaciones/spec.md) | Historial con dos cuentas validado manualmente (2026-12-14); T-013 E2E completo y smoke autenticado pendientes | Incluida en 0.8.0 |
| 005 | [Búsqueda, filtros y resumen de cotizaciones](005-busqueda-filtros-resumen/spec.md) | Búsqueda y resumen validados manualmente (2026-12-14); T-012 E2E pendiente | Incluida en 0.8.0 |
| 006 | [Catálogo personal de precios, materiales y líneas](006-catalogo-personal/spec.md) | Separación por cuenta validada manualmente (2026-12-14); T-012 E2E completo pendiente | Incluida en 0.8.0 |
| 007 | [Compartir por WhatsApp, vista pública y PDF membretado](007-compartir-cotizacion/spec.md) | WhatsApp y vista pública validados manualmente (2026-12-14); descarga real del PDF y E2E móvil pendientes | Incluida en 0.8.0 |
| 008 | [Cotización conversacional con imágenes y dictado por voz](008-conversacion-imagenes-voz/spec.md) | Imágenes en conversación validadas manualmente (2026-12-14); smoke autenticado y T-014 en dispositivos reales pendientes | Incluida en 0.8.0 |

La [copia única de OpenAPI 0.8.0](001-cotizacion-copiloto/contracts/openapi.yaml) viene del backend y se sincronizó en el [PR #27](https://github.com/Elrorro334/aws-hack-corte-limpio-front/pull/27).

La [spec 009](009-portada-taller/spec.md) define la portada pública del taller. No añade rutas al API.

## Candidatas futuras (sin spec todavía)

- Aceptación de la cotización por el cliente final desde la vista pública.
- Dictado en navegadores sin Web Speech API (transcripción en el back).

- Multi-taller con roles (el inicio de sesión base ya está en la spec 001).
