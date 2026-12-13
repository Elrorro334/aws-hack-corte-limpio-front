# Spec 001: Copiloto de cotización (interfaz)

- **ID:** 001-cotizacion-copiloto
- **Estado:** Borrador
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
- Despliegue en Amplify Hosting.

### Fuera

- Inicio de sesión, historial de cotizaciones y administración del catálogo (specs futuras).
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

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-001-01 | La interfaz DEBERÁ leer la URL del API exclusivamente desde `NEXT_PUBLIC_API_BASE_URL`, sin URLs ni llaves fijas en el código. |
| NFR-001-02 | La interfaz DEBERÁ usar únicamente el modo claro de Tailwind CSS, sin variantes `dark:`. |
| NFR-001-03 | La interfaz DEBERÁ ser usable en pantallas desde 360 px de ancho. |
| NFR-001-04 | La interfaz DEBERÁ validar en el cliente que la descripción tenga entre 1 y 2000 caracteres antes de enviarla. |
| NFR-001-05 | La interfaz DEBERÁ usar tipos TypeScript derivados de `contracts/openapi.yaml`. |
| NFR-001-06 | La interfaz DEBERÁ cumplir contraste WCAG AA en texto y controles, y todos los campos DEBERÁN tener etiqueta. |
| NFR-001-07 | La aplicación DEBERÁ desplegarse en AWS Amplify Hosting en `us-east-2`. |
| NFR-001-08 | Si una solicitud al API excede 20 segundos, entonces la interfaz DEBERÁ cancelarla y mostrar un mensaje de reintento. |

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

## 7. Preguntas abiertas

- Nombre comercial y logotipo para el encabezado.
- ¿Se muestran las medidas en metros o en centímetros por defecto? El MVP muestra metros con dos decimales.
