# Registro consolidado de requisitos (frontend)

Fuente única de IDs de requisitos de la interfaz. Los IDs `FR-001-nn` de este repo son independientes de los del backend; el texto normativo está en cada `spec.md`.

Estados: Propuesto · Aprobado · Implementado · Verificado · Retirado.

## Funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-001-01 | Formulario de descripción en `/cotizar` | 001 | Propuesto | T-007 |
| FR-001-02 | Generar borrador y navegar a la cotización | 001 | Propuesto | T-005, T-008 |
| FR-001-03 | Indicador de progreso y botón deshabilitado | 001 | Propuesto | T-007 |
| FR-001-04 | Mostrar partidas con medidas, materiales, estado e importe | 001 | Propuesto | T-010 |
| FR-001-05 | Resaltar partidas incompletas con preguntas | 001 | Propuesto | T-012, T-013 |
| FR-001-06 | Resaltar partidas sin precio con materiales faltantes | 001 | Propuesto | T-012 |
| FR-001-07 | Guardar partidas editadas y mostrar recálculo | 001 | Propuesto | T-005, T-013 |
| FR-001-08 | Mostrar totales del API sin recalcular | 001 | Propuesto | T-010 |
| FR-001-09 | Cargar cotización por ruta | 001 | Propuesto | T-005, T-010 |
| FR-001-10 | Página de no encontrada | 001 | Propuesto | T-011 |
| FR-001-11 | Manejo de 503 con reintento | 001 | Propuesto | T-009 |
| FR-001-12 | Manejo de 400 junto al campo | 001 | Propuesto | T-009 |

## No funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-001-01 | URL del API solo por `NEXT_PUBLIC_API_BASE_URL` | 001 | Propuesto | T-003, T-016 |
| NFR-001-02 | Solo modo claro | 001 | Propuesto | T-001, T-002 |
| NFR-001-03 | Usable desde 360 px | 001 | Propuesto | T-006 |
| NFR-001-04 | Validación de longitud en cliente | 001 | Propuesto | T-007 |
| NFR-001-05 | Tipos derivados del contrato | 001 | Propuesto | T-004 |
| NFR-001-06 | Contraste WCAG AA y etiquetas | 001 | Propuesto | T-002, T-014 |
| NFR-001-07 | Despliegue en Amplify `us-east-2` | 001 | Propuesto | T-015 |
| NFR-001-08 | Timeout de 20 s con reintento | 001 | Propuesto | T-005 |
