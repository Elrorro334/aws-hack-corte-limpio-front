# Registro consolidado de requisitos (frontend)

Fuente única de IDs de requisitos de la interfaz. Los IDs `FR-001-nn` de este repo son independientes de los del backend; el texto normativo está en cada `spec.md`.

Estados: Propuesto · Aprobado · Implementado · Verificado · Retirado.

## Funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-001-01 | Formulario de descripción en `/cotizar` | 001 | Propuesto | T-013 |
| FR-001-02 | Generar borrador y navegar a la cotización | 001 | Propuesto | T-009, T-010, T-013 |
| FR-001-03 | Indicador de progreso y botón deshabilitado | 001 | Propuesto | T-013 |
| FR-001-04 | Mostrar partidas con medidas, materiales, estado e importe | 001 | Propuesto | T-008, T-015 |
| FR-001-05 | Resaltar partidas incompletas con preguntas | 001 | Propuesto | T-017, T-018 |
| FR-001-06 | Resaltar partidas sin precio con materiales faltantes | 001 | Propuesto | T-017 |
| FR-001-07 | Guardar partidas editadas y mostrar recálculo | 001 | Propuesto | T-009, T-010, T-018 |
| FR-001-08 | Mostrar totales del API sin recalcular | 001 | Propuesto | T-008, T-015 |
| FR-001-09 | Cargar cotización por ruta | 001 | Propuesto | T-009, T-010, T-015 |
| FR-001-10 | Página de no encontrada | 001 | Propuesto | T-016 |
| FR-001-11 | Manejo de 503 con reintento | 001 | Propuesto | T-007, T-014 |
| FR-001-12 | Manejo de 400 junto al campo | 001 | Propuesto | T-007, T-014 |

## No funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-001-01 | URL del API solo por `NEXT_PUBLIC_API_BASE_URL` | 001 | Propuesto | T-005, T-021 |
| NFR-001-02 | Solo modo claro | 001 | Propuesto | T-001, T-004 |
| NFR-001-03 | Usable desde 360 px | 001 | Propuesto | T-012 |
| NFR-001-04 | Validación de longitud en cliente | 001 | Propuesto | T-008, T-013 |
| NFR-001-05 | Tipos derivados del contrato | 001 | Propuesto | T-006 |
| NFR-001-06 | Contraste WCAG AA y etiquetas | 001 | Propuesto | T-004, T-019 |
| NFR-001-07 | Despliegue en Amplify `us-east-2` | 001 | Propuesto | T-020 |
| NFR-001-08 | Timeout de 20 s con reintento | 001 | Propuesto | T-010 |
