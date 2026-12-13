# Tareas 001: Copiloto de cotización (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Reglas: cada tarea cabe en un commit, referencia requisitos y define su verificación. `[P]` indica que puede hacerse en paralelo con la anterior.

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Crear la app Next.js con TypeScript, App Router y Tailwind CSS en la raíz del repo, conservando la documentación. | NFR-001-02 | `npm run build` correcto. | ☐ |
| T-002 | Fijar modo claro: quitar estilos oscuros de la plantilla y definir paleta clara. | NFR-001-02, 06 | CA-001-08. | ☐ |
| T-003 | Agregar `.env.example` y lectura validada de `NEXT_PUBLIC_API_BASE_URL`. | NFR-001-01 | Error claro si falta la variable. | ☐ |
| T-004 | Generar `lib/api/tipos.ts` desde el contrato con `openapi-typescript` y script `npm run tipos`. | NFR-001-05 | Tipos compilan. | ☐ |
| T-005 | Cliente API con timeout de 20 s y traducción del esquema `Error`. | FR-001-02, 07, 09, NFR-001-08 | Pruebas con respuestas simuladas. | ☐ |
| T-006 | Layout base con encabezado y contenedor responsivo. | NFR-001-03 | CA-001-09. | ☐ |
| T-007 | Página `/cotizar` con formulario, validación de longitud e indicador. | FR-001-01, 03, NFR-001-04 | CA-001-10. | ☐ |
| T-008 | Envío del borrador y navegación a `/cotizaciones/{id}`. | FR-001-02 | CA-001-01. | ☐ |
| T-009 | Manejo de errores 400 y 503 con reintento conservando el texto. | FR-001-11, 12 | CA-001-06. | ☐ |
| T-010 | Página `/cotizaciones/[id]` de solo lectura con partidas y totales. | FR-001-04, 08, 09 | CA-001-02. | ☐ |
| T-011 | Página de cotización no encontrada. | FR-001-10 | CA-001-05. | ☐ |
| T-012 | Resaltado de partidas `incompleta` y `sin_precio` con preguntas y materiales faltantes. | FR-001-05, 06 | CA-001-04. | ☐ |
| T-013 | Edición de partidas y guardado con recálculo del API. | FR-001-05, 07 | CA-001-03. | ☐ |
| T-014 | Revisión de accesibilidad: etiquetas y contraste. | NFR-001-06 | Revisión con Lighthouse. | ☐ |
| T-015 | Configurar Amplify Hosting en `us-east-2` con la variable del API y registrar el dominio en el backend. | NFR-001-07 | CA-001-11. | ☐ |
| T-016 | Escaneo de secretos y URLs fijas. | NFR-001-01 | CA-001-07. | ☐ |
