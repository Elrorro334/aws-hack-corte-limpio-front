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
| FR-001-13 | Redirección a inicio de sesión y regreso | 001 | Propuesto | T-022, T-023 |
| FR-001-14 | Cerrar sesión con revocación | 001 | Propuesto | T-023, T-028 |
| FR-001-15 | Renovación de sesión ante 401 | 001 | Propuesto | T-023, T-028 |
| FR-001-16 | Manejo de 422 | 001 | Propuesto | T-028 |
| FR-001-17 | Manejo de 429 con `Retry-After` | 001 | Propuesto | T-028 |
| FR-001-18 | `Idempotency-Key` por intento | 001 | Propuesto | T-010 |

## No funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-001-01 | Navegador solo habla con el BFF; URL del backend en `API_BASE_URL` | 001 | Propuesto | T-005, T-021, T-024 |
| NFR-001-02 | Solo modo claro | 001 | Propuesto | T-001, T-004 |
| NFR-001-03 | Usable desde 360 px | 001 | Propuesto | T-012 |
| NFR-001-04 | Validación de longitud en cliente | 001 | Propuesto | T-008, T-013 |
| NFR-001-05 | Tipos derivados del contrato | 001 | Propuesto | T-006 |
| NFR-001-06 | Contraste WCAG AA y etiquetas | 001 | Propuesto | T-004, T-019 |
| NFR-001-07 | Despliegue en Amplify `us-east-2` | 001 | Propuesto | T-020 |
| NFR-001-08 | Timeout de 20 s con reintento | 001 | Propuesto | T-010 |
| NFR-001-09 | Tokens solo en cookies `__Host-` httpOnly | 001 | Propuesto | T-023 |
| NFR-001-10 | CSP con nonce y encabezados de seguridad | 001 | Propuesto | T-022 |
| NFR-001-11 | 403 por `Origin` ajeno | 001 | Propuesto | T-025 |
| NFR-001-12 | Catálogo cacheado 5 min; cotizaciones `no-store` | 001 | Propuesto | T-025, T-026 |
| NFR-001-13 | Cumplir los NFR transversales | 001 | Propuesto | T-031 |

## Transversales (aplican a toda spec)

Redactados en EARS. Toda spec los hereda (constitución P12, P13 y P14).

| ID | Requisito | ADR |
|----|-----------|-----|
| NFR-T-01 | La interfaz DEBERÁ mantener una cobertura de pruebas unitarias e integración de al menos 90 % de líneas, ramas, funciones y sentencias. | 0004 |
| NFR-T-02 | La interfaz DEBERÁ mantener un puntaje de mutación de al menos 90 % medido con StrykerJS. | 0004 |
| NFR-T-03 | Cuando se despliegue una versión, la interfaz DEBERÁ ejecutar pruebas de smoke contra el entorno y DEBERÁ marcar el despliegue como fallido si alguna falla. | 0004 |
| NFR-T-04 | Las pruebas de integración DEBERÁN simular el backend con MSW según el contrato, sin llamar a servicios reales. | 0004 |
| NFR-T-05 | La interfaz DEBERÁ autenticar con Cognito usando Authorization Code con PKCE resuelto en el servidor. | 0003 |
| NFR-T-06 | La interfaz DEBERÁ mantener los tokens fuera del alcance de JavaScript del navegador. | 0003 |
| NFR-T-07 | La interfaz DEBERÁ aplicar CSP con nonce y encabezados de seguridad en todas las respuestas. | 0003 |
| NFR-T-08 | La interfaz DEBERÁ renderizar todo contenido externo, incluido el del modelo, como texto y nunca como HTML. | 0003 |
| NFR-T-09 | La interfaz DEBERÁ usar dependencias con versión fija por lockfile, sin vulnerabilidades altas o críticas, y DEBERÁ generar un SBOM por versión. | 0003 |
| NFR-T-10 | Cuando se proponga un cambio, el repositorio DEBERÁ ejecutar escaneo de secretos y análisis estático, y DEBERÁ bloquear el cambio ante hallazgos altos o críticos. | 0003 |
| NFR-T-11 | La interfaz DEBERÁ cachear en servidor solo datos no personales y DEBERÁ responder `no-store` en datos del usuario. | 0003 |
| NFR-T-12 | Si ocurre una condición no controlada, entonces la interfaz DEBERÁ mostrar un mensaje genérico sin detalles internos y registrar el error con `X-Request-Id`. | 0003 |
| NFR-T-13 | La interfaz DEBERÁ ejecutarse sin estado en el servidor para escalar horizontalmente en Amplify. | 0003 |
