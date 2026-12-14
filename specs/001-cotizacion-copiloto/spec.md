# Spec 001: Copiloto de cotización (interfaz)

- **ID:** 001-cotizacion-copiloto
- **Estado:** Implementada y verificada (2026-12-14); contrato compartido vigente 0.8.0.
- **Fecha:** 2026-12-12
- **Repos afectados:** front (consumidor) · back (dueño del contrato y de los requisitos del API)

## 1. Contexto

El encargado de un taller de vidriería y cancelería necesita cotizar en minutos, desde el mostrador o el celular, sin llenar formularios largos. Esta spec define la interfaz que le permite escribir el trabajo en lenguaje natural, revisar el borrador que arma el copiloto, completar lo que falte y ver los totales. Los requisitos del API están en la spec 001 del backend.

## 2. Alcance

### Dentro

- Aplicación Next.js con Tailwind CSS en modo claro.
- Pantalla para describir el trabajo y generar un borrador.
- Vista del borrador con partidas, estado, preguntas aclaratorias, materiales faltantes y totales.
- Edición de partidas y recálculo vía API.
- Consulta de una cotización por su enlace.
- Inicio y cierre de sesión con Amazon Cognito a través de un BFF con cookies httpOnly.
- Encabezados de seguridad, CSP y caché en servidor del catálogo.
- Despliegue en Amplify Hosting.

### Fuera

- Historial de cotizaciones, multi-taller con roles y administración del catálogo (specs futuras).
- Exportación a PDF y envío al cliente (spec futura).
- Modo oscuro.

## 3. Actores y glosario

Se usan los términos de la spec 001 del backend (partida, tipo de pieza, línea de aluminio, acabado, vidrio, catálogo, borrador).

## 4. Requisitos funcionales (EARS)

| ID | Requisito |
|----|-----------|
| FR-001-01 | La interfaz DEBERÁ ofrecer en la ruta `/cotizar` un campo de texto para la descripción, un campo opcional de cliente y un botón "Generar cotización". |
| FR-001-02 | Cuando el usuario presione "Generar cotización" con una descripción válida, la interfaz DEBERÁ enviar `POST /v1/cotizaciones/borradores` y, al recibir 201, navegar a `/cotizaciones/{id}`. |
| FR-001-03 | Mientras espera la respuesta del API, la interfaz DEBERÁ mostrar un indicador de progreso y deshabilitar el botón para evitar envíos duplicados. |
| FR-001-04 | Cuando se muestre una cotización, la interfaz DEBERÁ presentar cada partida con tipo de pieza, medidas en metros, cantidad, línea, acabado, vidrio, estado e importe. |
| FR-001-05 | Cuando una partida esté `incompleta`, la interfaz DEBERÁ resaltarla y mostrar sus preguntas aclaratorias junto a los campos faltantes editables. |
| FR-001-06 | Cuando una partida esté `sin_precio`, la interfaz DEBERÁ resaltarla y listar los materiales faltantes del catálogo. |
| FR-001-07 | Cuando el usuario guarde cambios en las partidas, la interfaz DEBERÁ enviar `PUT /v1/cotizaciones/{id}/partidas` y reemplazar la vista con la cotización recalculada que devuelve el API. |
| FR-001-08 | La interfaz DEBERÁ mostrar subtotal, IVA con su tasa y total en MXN tal como los devuelve el API, sin recalcularlos en el cliente. |
| FR-001-09 | Cuando el usuario abra `/cotizaciones/{id}`, la interfaz DEBERÁ cargar la cotización con `GET /v1/cotizaciones/{id}`. |
| FR-001-10 | Si el API responde 404, entonces la interfaz DEBERÁ mostrar "Cotización no encontrada" y un enlace a `/cotizar`. |
| FR-001-11 | Si el API responde 503 con `COPILOTO_NO_DISPONIBLE`, entonces la interfaz DEBERÁ conservar el texto escrito y mostrar el mensaje del API con la opción de reintentar. |
| FR-001-12 | Si el API responde 400, entonces la interfaz DEBERÁ mostrar el mensaje del API junto al campo afectado. |
| FR-001-13 | Cuando un usuario sin sesión abra `/cotizar` o `/cotizaciones/{id}`, la interfaz DEBERÁ redirigirlo al inicio de sesión de Cognito y, al volver, llevarlo a la ruta original. |
| FR-001-14 | Cuando el usuario elija "Cerrar sesión", la interfaz DEBERÁ revocar la sesión en el servidor, borrar las cookies y mostrar la pantalla de inicio. |
| FR-001-15 | Si el API responde 401 durante el uso, entonces la interfaz DEBERÁ intentar renovar la sesión en el servidor una vez y, si falla, redirigir al inicio de sesión conservando el texto escrito. |
| FR-001-16 | Si el API responde 422 `CONTENIDO_NO_PERMITIDO`, entonces la interfaz DEBERÁ mostrar el mensaje del API y conservar el texto para que el usuario lo corrija. |
| FR-001-17 | Si el API responde 429, entonces la interfaz DEBERÁ mostrar cuánto esperar según `Retry-After` y deshabilitar el envío mientras tanto. |
| FR-001-18 | Cuando el usuario genere un borrador, la interfaz DEBERÁ enviar un `Idempotency-Key` nuevo por intento y reutilizarlo en los reintentos de ese mismo intento. |

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-001-01 | El navegador DEBERÁ comunicarse solo con el BFF del mismo origen (`/api/*`), y el BFF DEBERÁ leer la URL del backend exclusivamente de `API_BASE_URL`, sin URLs ni llaves fijas en el código. |
| NFR-001-02 | La interfaz DEBERÁ usar únicamente el modo claro de Tailwind CSS, sin variantes `dark:`. |
| NFR-001-03 | La interfaz DEBERÁ ser usable en pantallas desde 360 px de ancho. |
| NFR-001-04 | La interfaz DEBERÁ validar en el cliente que la descripción tenga entre 1 y 2000 caracteres antes de enviarla. |
| NFR-001-05 | La interfaz DEBERÁ usar tipos TypeScript derivados de `contracts/openapi.yaml`. |
| NFR-001-06 | La interfaz DEBERÁ cumplir contraste WCAG AA en texto y controles, y todos los campos DEBERÁN tener etiqueta. |
| NFR-001-07 | La aplicación DEBERÁ desplegarse en AWS Amplify Hosting en `us-east-2`. |
| NFR-001-08 | Si una solicitud al API excede 20 segundos, entonces la interfaz DEBERÁ cancelarla y mostrar un mensaje de reintento. |
| NFR-001-09 | La interfaz DEBERÁ mantener los tokens de Cognito solo en cookies `__Host-` con `HttpOnly`, `Secure` y `SameSite=Strict`, nunca en almacenamiento accesible a JavaScript. |
| NFR-001-10 | La interfaz DEBERÁ enviar en toda respuesta una CSP con nonce y los encabezados HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `frame-ancestors 'none'`. |
| NFR-001-11 | Si una solicitud que cambia estado llega al BFF con un `Origin` distinto al propio, entonces el BFF DEBERÁ rechazarla con estado 403. |
| NFR-001-12 | El BFF DEBERÁ cachear el catálogo de precios durante 5 minutos y DEBERÁ responder con `Cache-Control: private, no-store` todo dato de cotizaciones. |
| NFR-001-13 | La interfaz DEBERÁ cumplir todos los NFR transversales `NFR-T-*` de `specs/requirements.md`. |

## 6. Criterios de aceptación

| ID | Requisitos | Dado / Cuando / Entonces |
|----|------------|--------------------------|
| CA-001-01 | FR-001-01, 02, 03 | Dado el API disponible, cuando el usuario escribe una descripción y genera, entonces ve el indicador, el botón queda deshabilitado y al terminar está en `/cotizaciones/{id}`. |
| CA-001-02 | FR-001-04, 08 | Dada una cotización con dos partidas completas, cuando se muestra, entonces se ven ambas con su importe y los totales coinciden con el JSON del API. |
| CA-001-03 | FR-001-05, 07 | Dada una partida incompleta sin alto, cuando el usuario captura el alto y guarda, entonces la partida pasa a completa y los totales cambian. |
| CA-001-04 | FR-001-06 | Dada una partida `sin_precio`, cuando se muestra, entonces se ve resaltada con el material faltante. |
| CA-001-05 | FR-001-09, 10 | Dado un `id` inexistente, cuando se abre su ruta, entonces se ve "Cotización no encontrada" con enlace a `/cotizar`. |
| CA-001-06 | FR-001-11 | Dado el API respondiendo 503, cuando el usuario genera, entonces el texto se conserva y aparece la opción de reintentar. |
| CA-001-07 | NFR-001-01 | Una búsqueda de URLs del API y de patrones de secretos en el código no encuentra coincidencias fuera de `.env.example`. |
| CA-001-08 | NFR-001-02 | Una búsqueda de `dark:` en el código no encuentra coincidencias. |
| CA-001-09 | NFR-001-03 | A 360 px de ancho no hay desplazamiento horizontal en `/cotizar` ni en la cotización. |
| CA-001-10 | NFR-001-04, FR-001-12 | Con 2001 caracteres el botón no envía y se muestra el límite. |
| CA-001-11 | NFR-001-07 | La URL de Amplify carga `/cotizar` y genera un borrador contra el API desplegado. |
| CA-001-12 | FR-001-13 | Sin sesión, abrir `/cotizar` redirige a Cognito y, tras iniciar sesión, regresa a `/cotizar`. |
| CA-001-13 | FR-001-14 | Tras cerrar sesión, las cookies de sesión no existen y `/cotizar` vuelve a pedir inicio de sesión. |
| CA-001-14 | FR-001-15 | Con el token expirado, la primera solicitud renueva la sesión sin perder el texto; con la renovación inválida, redirige al inicio de sesión. |
| CA-001-15 | FR-001-16, FR-001-17 | Con respuestas 422 y 429 simuladas, se ven sus mensajes, el texto se conserva y el botón respeta `Retry-After`. |
| CA-001-16 | FR-001-18 | Un reintento tras timeout envía el mismo `Idempotency-Key`; un envío nuevo usa otro. |
| CA-001-17 | NFR-001-09 | En el navegador, `document.cookie`, `localStorage` y `sessionStorage` no contienen tokens. |
| CA-001-18 | NFR-001-10 | Las respuestas de `/cotizar` incluyen CSP con nonce y los encabezados exigidos. |
| CA-001-19 | NFR-001-11 | Un POST al BFF con `Origin` ajeno responde 403. |
| CA-001-20 | NFR-001-12 | Dos lecturas del catálogo en menos de 5 minutos generan una sola llamada al backend; las respuestas de cotizaciones llevan `no-store`. |
| CA-001-21 | NFR-001-13 | `npm run calidad` termina en verde con cobertura y mutación ≥ 90 %, y las pruebas de smoke pasan contra Amplify. |

## 7. Preguntas abiertas

- Nombre comercial y logotipo para el encabezado.
- ¿Se muestran las medidas en metros o en centímetros por defecto? El MVP muestra metros con dos decimales.
