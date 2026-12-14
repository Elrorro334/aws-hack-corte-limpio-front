# Registro consolidado de requisitos (frontend)

Fuente única de IDs de requisitos de la interfaz. Los IDs `FR-001-nn` de este repo son independientes de los del backend; el texto normativo está en cada `spec.md`.

Estados: Propuesto · Aprobado · Implementado · Verificado · Retirado.

## Funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-001-01 | Formulario de descripción en `/cotizar` | 001 | Verificado | T-013 |
| FR-001-02 | Generar borrador y navegar a la cotización | 001 | Verificado | T-009, T-010, T-013 |
| FR-001-03 | Indicador de progreso y botón deshabilitado | 001 | Verificado | T-013 |
| FR-001-04 | Mostrar partidas con medidas, materiales, estado e importe | 001 | Verificado | T-008, T-015 |
| FR-001-05 | Resaltar partidas incompletas con preguntas | 001 | Verificado | T-017, T-018 |
| FR-001-06 | Resaltar partidas sin precio con materiales faltantes | 001 | Verificado | T-017 |
| FR-001-07 | Guardar partidas editadas y mostrar recálculo | 001 | Verificado | T-009, T-010, T-018 |
| FR-001-08 | Mostrar totales del API sin recalcular | 001 | Verificado | T-008, T-015 |
| FR-001-09 | Cargar cotización por ruta | 001 | Verificado | T-009, T-010, T-015 |
| FR-001-10 | Página de no encontrada | 001 | Verificado | T-016 |
| FR-001-11 | Manejo de 503 con reintento | 001 | Verificado | T-007, T-014 |
| FR-001-12 | Manejo de 400 junto al campo | 001 | Verificado | T-007, T-014 |
| FR-001-13 | Redirección a inicio de sesión y regreso | 001 | Verificado | T-022, T-023 |
| FR-001-14 | Cerrar sesión con revocación | 001 | Verificado | T-023, T-028 |
| FR-001-15 | Renovación de sesión ante 401 | 001 | Verificado | T-023, T-028 |
| FR-001-16 | Manejo de 422 | 001 | Verificado | T-028 |
| FR-001-17 | Manejo de 429 con `Retry-After` | 001 | Verificado | T-028 |
| FR-001-18 | `Idempotency-Key` por intento | 001 | Verificado | T-010 |

## No funcionales

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-001-01 | Navegador solo habla con el BFF; URL del backend en `API_BASE_URL` | 001 | Verificado | T-005, T-021, T-024 |
| NFR-001-02 | Solo modo claro | 001 | Verificado | T-001, T-004 |
| NFR-001-03 | Usable desde 360 px | 001 | Verificado | T-012 |
| NFR-001-04 | Validación de longitud en cliente | 001 | Verificado | T-008, T-013 |
| NFR-001-05 | Tipos derivados del contrato | 001 | Verificado | T-006 |
| NFR-001-06 | Contraste WCAG AA y etiquetas | 001 | Verificado | T-004, T-019 |
| NFR-001-07 | Despliegue en Amplify `us-east-2` | 001 | Verificado | T-020 |
| NFR-001-08 | Timeout de 20 s con reintento | 001 | Verificado | T-010 |
| NFR-001-09 | Tokens solo en cookies `__Host-` httpOnly | 001 | Verificado | T-023 |
| NFR-001-10 | CSP con nonce y encabezados de seguridad | 001 | Verificado | T-022 |
| NFR-001-11 | 403 por `Origin` ajeno | 001 | Verificado | T-025 |
| NFR-001-12 | Catálogo cacheado 5 min; cotizaciones `no-store` | 001 | Verificado | T-025, T-026 |
| NFR-001-13 | Cumplir los NFR transversales | 001 | Verificado | T-031 |

## Spec 004 (desplegada en producción, pendiente T-013)

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-004-01 | Lista de cotizaciones activas en `/cotizaciones` | 004 | Implementado | T-003, T-006 |
| FR-004-02 | Tarjeta con cliente, descripción, fecha, total y pendientes | 004 | Implementado | T-002, T-006 |
| FR-004-03 | Abrir la cotización desde la tarjeta | 004 | Implementado | T-006 |
| FR-004-04 | "Cargar más" sin duplicados | 004 | Implementado | T-006 |
| FR-004-05 | Pestaña "Archivadas" reflejada en la URL | 004 | Implementado | T-006 |
| FR-004-06 | Estados vacíos | 004 | Implementado | T-006 |
| FR-004-07 | Archivar sin diálogo, con "Deshacer" | 004 | Implementado | T-007 |
| FR-004-08 | Restaurar desde la lista o la vista | 004 | Implementado | T-007, T-008 |
| FR-004-09 | Vista de archivada en solo lectura | 004 | Implementado | T-008 |
| FR-004-10 | Encabezado con navegación y cierre de sesión | 004 | Implementado | T-009 |
| FR-004-11 | Inicio y retorno de login a `/cotizaciones` | 004 | Implementado | T-009 |
| FR-004-12 | Borrador nuevo aparece en la lista | 004 | Implementado | T-006 |
| FR-004-13 | Errores con reintento sin perder tarjetas | 004 | Implementado | T-006, T-007 |
| NFR-004-01 | Solo BFF; parámetros validados con `zod` estricto | 004 | Implementado | T-004 |
| NFR-004-02 | `Origin`, ULID y cuerpo estricto en archivar | 004 | Implementado | T-005 |
| NFR-004-03 | `no-store` y sin caché de Next.js para datos del usuario | 004 | Implementado | T-004, T-005, T-010 |
| NFR-004-04 | Contenido como texto | 004 | Implementado | T-006, T-010 |
| NFR-004-05 | Render dinámico con nonce y sin violaciones de CSP | 004 | Implementado | T-009, T-011 |
| NFR-004-06 | `Link` interno y `<a>` para `/api/auth/*` | 004 | Implementado | T-009, T-010 |
| NFR-004-07 | Una renovación ante 401 y salida a `/sesion-cerrada` | 004 | Implementado | T-004, T-006 |
| NFR-004-08 | WCAG 2.2 AA en la lista | 004 | Implementado | T-006, T-007, T-011 |
| NFR-004-09 | 360 px sin desbordamiento, modo claro | 004 | Implementado | T-006, T-011 |
| NFR-004-10 | `X-Request-Id` y logs sin datos del cliente | 004 | Implementado | T-004 |
| NFR-004-11 | Integrar solo después del back 0.3.0 | 004 | Implementado | T-012 |
| NFR-004-12 | Primera página en Server Component, sin `useEffect` | 004 | Implementado | T-006 |
| NFR-004-13 | `loading.tsx`, `error.tsx`, `metadata` y `scroll={false}` | 004 | Implementado | T-006 |
| NFR-004-14 | Paleta del logo en todo el front, solo tokens | 004 | Implementado | T-000 |
| NFR-004-15 | Isotipo en el encabezado con `next/image` | 004 | Implementado | T-000 |
| NFR-004-16 | `Readonly<Props>`, `await searchParams`, `private, no-store` | 004 | Implementado | T-004, T-005, T-006 |

## Spec 005 (implementada, pendiente despliegue y T-012)

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-005-01 | Resumen con tres tarjetas | 005 | Implementado | T-006 |
| FR-005-02 | Conteo parcial | 005 | Implementado | T-002, T-006 |
| FR-005-03 | Tarjetas que aplican filtros | 005 | Implementado | T-006 |
| FR-005-04 | Buscador con debounce de 400 ms | 005 | Implementado | T-007 |
| FR-005-05 | Estado y fechas en la URL | 005 | Implementado | T-007 |
| FR-005-06 | Chips y "Limpiar todo" | 005 | Implementado | T-007 |
| FR-005-07 | Estado sin resultados | 005 | Implementado | T-007 |
| FR-005-08 | "Seguir buscando" | 005 | Implementado | T-007 |
| FR-005-09 | Resumen actualizado al archivar o restaurar | 005 | Implementado | T-008 |
| FR-005-10 | Filtros desde la URL en el render del servidor | 005 | Implementado | T-008 |
| FR-005-11 | Validación de rango en el cliente | 005 | Implementado | T-002, T-007 |
| NFR-005-01 | BFF con `zod` estricto y `Origin` | 005 | Implementado | T-004 |
| NFR-005-02 | Texto buscado fuera de URL, almacenamiento y logs | 005 | Implementado | T-004, T-007, T-009 |
| NFR-005-03 | `private, no-store` sin caché de Next.js | 005 | Implementado | T-004, T-005 |
| NFR-005-04 | Resumen y lista en paralelo en el servidor | 005 | Implementado | T-005, T-008 |
| NFR-005-05 | Cancelación y descarte de respuestas viejas | 005 | Implementado | T-003, T-007 |
| NFR-005-06 | WCAG 2.2 AA en resumen y filtros | 005 | Implementado | T-006, T-007, T-010 |
| NFR-005-07 | Paleta de marca | 005 | Implementado | T-006, T-009 |
| NFR-005-08 | 360 px con panel de filtros | 005 | Implementado | T-007, T-010 |
| NFR-005-09 | Esqueleto y CLS menor a 0.1 | 005 | Implementado | T-008, T-010 |
| NFR-005-10 | `Readonly<Props>`, `await searchParams`, fechas en CDMX | 005 | Implementado | T-002, T-008 |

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
