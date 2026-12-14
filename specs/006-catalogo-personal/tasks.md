# Tareas 006: Catálogo personal de precios, materiales y líneas (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Reglas: una tarea es atómica (cabe en un commit), referencia al menos un requisito y define su verificación. TDD en cada tarea: primero la prueba que falla, luego el código mínimo y al final el refactor.

Rama: `feature/006-catalogo-personal` desde `main`. Solo `main` despliega. Ningún commit lleva coautoría ni menciones a herramientas de IA. **El PR se integra solo después del despliegue en verde del back 006.**

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Copiar el contrato del back con la 006 y regenerar `tipos.ts`. | P9 | `diff` contra el back muestra solo la línea de descripción; `tsc` en verde. | ☐ |
| T-002 | Dominio: `interpretarPrecio`, `validarPorcentaje`, `agruparPorLinea`. | FR-006-02, 04, 11 | Pruebas: "$1,250.5", "1250,5", "1.250,50" (rechazo por ambigüedad), "0", "999999.99", "10.001", "-5"; porcentaje 0, −50, 100.01; agrupación de base y propios. | ☐ |
| T-003 | Gateway y casos de uso, incluido `crearLinea` con resultado por acabado. | FR-006-03, 05 a 12 | MSW: cuerpos exactos; secuencia de POST; error parcial (CA-006-04). | ☐ |
| T-004 | BFF de las cuatro rutas nuevas, `DELETE` en `clienteBackend` y `no-store` en `GET /api/catalogo`. | NFR-006-01, 02 | Pruebas: CA-006-07 y CA-006-08; `Idempotency-Key` obligatorio en ajuste masivo. | ☐ |
| T-005 | UI: página, pestañas y tablas con insignias, aviso de catálogo base y contador. | FR-006-01, 02, 14, 15, NFR-006-04, 05 | Testing Library: CA-006-01; axe sin violaciones. | ☐ |
| T-006 | UI: `CeldaPrecioEditable` e `InterruptorActivo` con optimista y reversión. | FR-006-03 a 05, NFR-006-03, 06 | Pruebas: CA-006-02 y CA-006-03; Enter, Escape y salida del campo. | ☐ |
| T-007 | UI: diálogos de nuevo vidrio, nueva línea, agregar acabado, restablecer y eliminar. | FR-006-06 a 10 | Pruebas: CA-006-04; mensajes de 409; foco atrapado y devuelto al cerrar. | ☐ |
| T-008 | UI: `DialogoAjusteMasivo`. | FR-006-11, 12 | Prueba: CA-006-05. | ☐ |
| T-009 | `BotonActualizarPrecios` en la vista de cotización. | FR-006-13 | Prueba: CA-006-06; oculto en archivadas. | ☐ |
| T-010 | Navegación y ruta privada; estado "disponible pronto". | NFR-006-07, 08 | Pruebas: redirección sin sesión; CA-006-11. | ☐ |
| T-011 | Calidad (cobertura, StrykerJS de lo cambiado), Playwright a 375 y 1280 px, PR y despliegue. | CA-006-09, 10, NFR-T | CI y despliegue en verde. | ☐ |
| T-012 | Punta a punta con el back 006 y dos cuentas reales. | CA-006-01 a 11 | Evidencia redactada en `checklist.md`. | ☐ |
| T-013 | `specs/requirements.md` y `memory.md`. | Todos | Estados según evidencia. | ☐ |
