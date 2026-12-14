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

## Spec 004 (historial con dos cuentas validado manualmente en producción el 2026-12-14; T-013 E2E completo y smoke autenticado pendientes)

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

## Spec 005 (búsqueda y resumen validados manualmente en producción el 2026-12-14; E2E T-012 pendiente)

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

## Spec 006 (separación por cuenta validada manualmente en producción el 2026-12-14; E2E T-012 pendiente): Catálogo personal (interfaz)

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-006-01 | Página `/catalogo` renderizada en servidor con pestaña Vidrios | 006 | Implementado | T-005 |
| FR-006-02 | Líneas agrupadas por línea y mano de obra por tipo de pieza | 006 | Implementado | T-002, T-005 |
| FR-006-03 | Edición en línea del precio con lo que devuelve el API | 006 | Implementado | T-003, T-006 |
| FR-006-04 | Validar el precio escrito sin llamar al BFF | 006 | Implementado | T-002, T-006 |
| FR-006-05 | Interruptor Activo con aviso de partidas sin precio | 006 | Implementado | T-003, T-006 |
| FR-006-06 | Restablecer precio base | 006 | Implementado | T-003, T-007 |
| FR-006-07 | Eliminar material propio con confirmación | 006 | Implementado | T-003, T-007 |
| FR-006-08 | Crear vidrio propio | 006 | Implementado | T-003, T-007 |
| FR-006-09 | Crear línea con varios acabados y resultado por acabado | 006 | Implementado | T-003, T-007 |
| FR-006-10 | Mensajes de 409 duplicado y límite | 006 | Implementado | T-003, T-007 |
| FR-006-11 | Ajuste masivo con confirmación e `Idempotency-Key` | 006 | Implementado | T-002, T-003, T-008 |
| FR-006-12 | Releer tras el ajuste masivo, sin calcular | 006 | Implementado | T-003, T-008 |
| FR-006-13 | "Actualizar precios" en la cotización | 006 | Implementado | T-009 |
| FR-006-14 | Aviso de catálogo base | 006 | Implementado | T-005 |
| FR-006-15 | Contador de propios y tope de 200 | 006 | Implementado | T-005 |

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-006-01 | BFF con `Origin`, tamaño y `zod` `.strict()` | 006 | Implementado | T-004 |
| NFR-006-02 | `private, no-store` en todas las rutas de catálogo | 006 | Implementado | T-004 |
| NFR-006-03 | Sin aritmética con precios en el front | 006 | Implementado | T-006 |
| NFR-006-04 | Tabla accesible con teclado y lector de pantalla | 006 | Implementado | T-005 |
| NFR-006-05 | Tarjetas en móvil con objetivos de 44 px | 006 | Implementado | T-005 |
| NFR-006-06 | Optimista solo en Activo, con reversión | 006 | Implementado | T-006 |
| NFR-006-07 | `/catalogo` privada con nonce | 006 | Implementado | T-010 |
| NFR-006-08 | Aviso "disponible pronto" sin el back 006 | 006 | Implementado | T-010 |

## Spec 007 (WhatsApp y vista pública validados manualmente en producción el 2026-12-14; descarga real del PDF y pruebas móviles T-014/T-016 pendientes): Compartir por WhatsApp, vista pública y PDF (interfaz)

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-007-01 | Formulario "Datos de mi taller" | 007 | Implementado | T-004 |
| FR-007-02 | Marcadores insertables y validación de la plantilla | 007 | Implementado | T-003, T-004 |
| FR-007-03 | Guardar perfil y regresar con `volver` interno | 007 | Implementado | T-004 |
| FR-007-04 | Ver y editar el nombre del cliente | 007 | Implementado | T-006 |
| FR-007-05 | Compartir bloqueado con panel de pendientes y acciones | 007 | Implementado | T-003, T-006 |
| FR-007-06 | Panel con los pendientes del 409 del back | 007 | Implementado | T-006 |
| FR-007-07 | Crear o actualizar el enlace al abrir el diálogo | 007 | Implementado | T-007 |
| FR-007-08 | Mensaje armado con la plantilla y editable | 007 | Implementado | T-003, T-007 |
| FR-007-09 | Reagregar el enlace si se borró del mensaje | 007 | Implementado | T-003, T-007 |
| FR-007-10 | Abrir WhatsApp con `wa.me` desde el gesto del usuario | 007 | Implementado | T-003, T-007 |
| FR-007-11 | Copiar enlace, copiar mensaje y compartir nativo | 007 | Implementado | T-007 |
| FR-007-12 | Estado del enlace y "Ver como cliente" | 007 | Implementado | T-007 |
| FR-007-13 | Dejar de compartir y generar enlace nuevo | 007 | Implementado | T-007 |
| FR-007-14 | Insignia de compartida y aviso de desactualizado | 007 | Implementado | T-008 |
| FR-007-15 | Vista pública con el diseño de Corte Limpio | 007 | Implementado | T-010 |
| FR-007-16 | Contacto por WhatsApp y llamada al taller | 007 | Implementado | T-010 |
| FR-007-17 | 404 uniforme en la vista pública | 007 | Implementado | T-010 |
| FR-007-18 | Vista pública en tarjetas y botón fijo en móvil | 007 | Implementado | T-010 |
| FR-007-19 | PDF tamaño carta como descarga | 007 | Implementado | T-012 |
| FR-007-20 | Diseño membretado del PDF | 007 | Implementado | T-011 |
| FR-007-21 | Pie con numeración y leyenda de CFDI | 007 | Implementado | T-011 |
| FR-007-22 | Fuentes Inter locales y formato es-MX | 007 | Implementado | T-011 |

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-007-01 | Solo BFF y `wa.me`; validación en el BFF | 007 | Implementado | T-005 |
| NFR-007-02 | Número y mensaje no salen del navegador | 007 | Implementado | T-005, T-007 |
| NFR-007-03 | `/c/*` sin sesión y token validado antes del back | 007 | Implementado | T-009 |
| NFR-007-04 | `no-store`, `noindex`, `no-referrer` y CSP en `/c/*` | 007 | Implementado | T-009, T-012 |
| NFR-007-05 | Metadatos públicos sin cliente ni importes | 007 | Implementado | T-010 |
| NFR-007-06 | Límite de 60 por IP del cliente final en `/c/*` | 007 | Implementado | T-009 |
| NFR-007-07 | PDF en Node.js, < 3 s y < 1 MB | 007 | Implementado | T-012, T-014 |
| NFR-007-08 | Página y PDF sin recalcular importes | 007 | Implementado | T-010, T-011 |
| NFR-007-09 | Diálogo accesible | 007 | Implementado | T-007 |
| NFR-007-10 | LCP < 2.5 s y sin errores de axe | 007 | Implementado | T-010 |
| NFR-007-11 | Grupos de rutas sin cambiar URLs | 007 | Implementado | T-002 |

## Spec 008 (imágenes en conversación validadas manualmente en producción el 2026-12-14; smoke autenticado y T-014 en dispositivos reales pendientes): Conversación con imágenes y voz (interfaz)

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| FR-008-01 | Compositor con texto, adjuntar, cámara, dictado y enviar | 008 | Implementado | T-008 |
| FR-008-02 | Máximo 3 imágenes por mensaje | 008 | Implementado | T-002, T-008 |
| FR-008-03 | Preparar imagen: orientación, 1568 px y JPEG | 008 | Implementado | T-002, T-006 |
| FR-008-04 | Error en imágenes ilegibles o pesadas | 008 | Implementado | T-006, T-008 |
| FR-008-05 | Subida inmediata con estado por miniatura | 008 | Implementado | T-006, T-008 |
| FR-008-06 | Enviar deshabilitado mientras suben | 008 | Implementado | T-008 |
| FR-008-07 | Enviar texto e ids y liberar `blob:` | 008 | Implementado | T-008 |
| FR-008-08 | Enter según el tipo de dispositivo | 008 | Implementado | T-008 |
| FR-008-09 | Borrador inicial con imágenes en `/cotizar` | 008 | Implementado | T-009 |
| FR-008-10 | Panel "Seguir cotizando" con historial | 008 | Implementado | T-010 |
| FR-008-11 | Burbujas de usuario y copiloto con chips | 008 | Implementado | T-002, T-010 |
| FR-008-12 | Indicador del turno en proceso | 008 | Implementado | T-002, T-010 |
| FR-008-13 | Resaltar partidas cambiadas y ofrecer deshacer | 008 | Implementado | T-010 |
| FR-008-14 | Deshacer con el `PUT` de partidas | 008 | Implementado | T-011 |
| FR-008-15 | Contador y tope de 30 turnos | 008 | Implementado | T-010 |
| FR-008-16 | Sin compositor en archivadas | 008 | Implementado | T-010 |
| FR-008-17 | Error de imagen inválida conservando el texto | 008 | Implementado | T-011 |
| FR-008-18 | Conflicto: recargar y conservar el texto | 008 | Implementado | T-011 |
| FR-008-19 | Reintento con la misma `Idempotency-Key` | 008 | Implementado | T-011 |
| FR-008-20 | Mensajes de 429 y 422 | 008 | Implementado | T-011 |
| FR-008-21 | Botón Dictar solo con Web Speech API | 008 | Implementado | T-007 |
| FR-008-22 | Aviso de privacidad del dictado la primera vez | 008 | Implementado | T-007 |
| FR-008-23 | Reconocimiento `es-MX` con texto provisional | 008 | Implementado | T-007 |
| FR-008-24 | Insertar el resultado en el cursor sin enviar | 008 | Implementado | T-007 |
| FR-008-25 | Detener al tocar, a los 60 s o al terminar | 008 | Implementado | T-007 |
| FR-008-26 | Mensajes por código de error del dictado | 008 | Implementado | T-002, T-007 |

| ID | Resumen | Spec | Estado | Tareas |
|----|---------|------|--------|--------|
| NFR-008-01 | El navegador no habla con S3 | 008 | Implementado | T-004 |
| NFR-008-02 | BFF de cargas valida tamaño, tipo y firma | 008 | Implementado | T-004 |
| NFR-008-03 | BFF sube a S3 y confirma con 204 | 008 | Implementado | T-004 |
| NFR-008-04 | BFF de mensajes con idempotencia, `zod` y 29 s | 008 | Implementado | T-005 |
| NFR-008-05 | Nada de texto, imágenes ni audio en el navegador | 008 | Implementado | T-012 |
| NFR-008-06 | Micrófono solo en rutas de cotización; `blob:` en `img-src` | 008 | Implementado | T-003 |
| NFR-008-07 | Preparación sin bloquear más de 200 ms | 008 | Implementado | T-006 |
| NFR-008-08 | Compositor y historial accesibles | 008 | Implementado | T-008 |
| NFR-008-09 | Desplazamiento del historial condicionado | 008 | Implementado | T-010 |
| NFR-008-10 | Web Speech detrás de un puerto probado con doble | 008 | Implementado | T-007 |
| NFR-008-11 | Sin cálculo de importes en el front | 008 | Implementado | T-011 |

## Spec 009: Portada para el taller

| ID | Resumen | Spec | Tarea |
|----|---------|------|-------|
| FR-009-01 | Portada pública con entrada al cotizador y a mis cotizaciones | 009 | T-001 |
| FR-009-02 | Explicación ilustrada en lenguaje de taller | 009 | T-001 |
| NFR-009-01 | Accesible desde 360 px y sin leer datos de cuenta | 009 | T-001 |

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
