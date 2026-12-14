# Spec 007: Compartir por WhatsApp, vista pública y PDF membretado (interfaz)

- **ID:** 007-compartir-cotizacion
- **Estado:** Compartir por WhatsApp y vista pública validados manualmente en producción el 2026-12-14; descarga real del PDF y prueba móvil (T-014 y T-016) pendientes. La plantilla de WhatsApp se normaliza a una línea desde el PR #24.
- **Fecha:** 2026-12-13
- **Depende de:** spec 005 del front desplegada y spec 007 del back desplegada (perfil, cliente, compartido y ruta pública).
- **Repos afectados:** front (diálogo, WhatsApp, página pública y PDF) · back (dueño del contrato, de la instantánea y de los requisitos del API, spec 007)

## 1. Contexto

Flujo completo:

1. **Datos del taller** (`/perfil`). El aluminero llena una vez su nombre comercial, teléfono, correo, ciudad, vigencia, condiciones y la plantilla del mensaje.
2. **Compartir.** En la cotización, el botón **Compartir** está **bloqueado** mientras haya pendientes y muestra exactamente qué falta, con un acceso directo para resolver cada cosa.
3. **Diálogo de compartir.** Genera el enlace público y arma un **mensaje editable** con la plantilla. Al tocar **Enviar por WhatsApp** se abre la app nativa de WhatsApp con el texto listo, opcionalmente dirigido a un número.
4. **Vista pública** (`/c/<token>`). El cliente final la abre sin cuenta, en su teléfono, con el diseño de Corte Limpio.
5. **PDF membretado** (`/c/<token>/pdf`). Se descarga desde la vista pública con todo el detalle.

El front solo **muestra** importes que vienen del back. No calcula nada.

## 2. Alcance

### Dentro

- Página privada `/perfil` ("Datos de mi taller").
- Edición del nombre del cliente desde la vista de la cotización.
- Botón **Compartir** con estado bloqueado y lista de pendientes.
- Diálogo de compartir:
  - mensaje editable con vista previa;
  - campo opcional "WhatsApp del cliente";
  - Enviar por WhatsApp, Copiar enlace, Copiar mensaje y Más opciones (Web Share API);
  - Ver como cliente;
  - estado del enlace (vistas, vencimiento);
  - Dejar de compartir y Generar enlace nuevo.
- Indicador "Compartida · vence {fecha}" y aviso "Editaste la cotización después de compartirla" en la vista de la cotización.
- Página pública `/c/[token]` sin sesión, con su propio layout sin el encabezado de la app.
- Route handler `/c/[token]/pdf` que genera el PDF con `@react-pdf/renderer`.
- Reorganización de rutas en grupos `(app)` y `(publico)` para que la vista pública no cargue el encabezado ni la sesión.
- BFF de perfil, cliente y compartido; copia del contrato y tipos regenerados.

### Fuera

- Envío automático por API de WhatsApp Business, correo o SMS.
- Logo propio del taller.
- Aceptación o firma de la cotización por el cliente final.
- Guardar el teléfono del cliente (no se envía al back ni se guarda en el navegador).

## 3. Actores y glosario

| Término | Significado |
|---------|-------------|
| Pendientes | Lo que bloquea compartir: falta perfil del taller, falta nombre del cliente, sin partidas, partidas incompletas o sin precio. La interfaz los anticipa con los datos que ya tiene; la fuente de verdad es el 409 del back. |
| Plantilla | Texto con marcadores `{cliente}`, `{folio}`, `{taller}`, `{total}` y `{enlace}`, guardado en el perfil. |
| Enlace universal de WhatsApp | `https://wa.me/?text=<mensaje>`, o `https://wa.me/52<10 dígitos>?text=<mensaje>` con número. En el teléfono abre la app nativa; en escritorio abre WhatsApp Desktop o WhatsApp Web. |
| Vista pública | `/c/<token>`: solo lectura, sin sesión, sin indexar. |
| PDF membretado | Documento tamaño carta con el diseño de Corte Limpio y los datos del taller (sección 4.5). |

## 4. Requisitos funcionales (EARS)

### 4.1 Datos del taller

| ID | Requisito |
|----|-----------|
| FR-007-01 | Cuando el usuario abra `/perfil`, la interfaz DEBERÁ mostrar el formulario "Datos de mi taller" con Nombre del taller (obligatorio), Teléfono, Correo, Ciudad, Vigencia de las cotizaciones (días, 15 por defecto), Condiciones comerciales y Mensaje para WhatsApp, prellenado con `GET /api/perfil` o vacío si responde 404. |
| FR-007-02 | El campo Mensaje para WhatsApp DEBERÁ mostrar los marcadores disponibles como botones que los insertan en la posición del cursor, una vista previa con datos de ejemplo y un error si falta `{enlace}` o hay un marcador desconocido. |
| FR-007-03 | Cuando el usuario guarde, la interfaz DEBERÁ enviar `PUT /api/perfil` con el teléfono sin espacios, guiones ni paréntesis, y si llegó desde Compartir (`?volver=/cotizaciones/{id}`), DEBERÁ regresar a esa cotización y reabrir el diálogo. El parámetro `volver` DEBERÁ aceptar solo rutas internas que empiecen con `/cotizaciones/`. |

### 4.2 Cliente y bloqueo

| ID | Requisito |
|----|-----------|
| FR-007-04 | La vista de la cotización DEBERÁ mostrar "Cliente: {nombre}" con "Editar", o "Agregar nombre del cliente" si no tiene. Al guardar DEBERÁ enviar `PUT /api/cotizaciones/{id}/cliente`. |
| FR-007-05 | Mientras haya pendientes conocidos, el botón Compartir DEBERÁ verse deshabilitado (`aria-disabled="true"`, con foco permitido) y, al activarlo, DEBERÁ abrir el panel "Para compartir falta:" con un renglón por pendiente y su acción: "Completar datos del taller" (lleva a `/perfil?volver=…`), "Agregar nombre del cliente" (enfoca el campo), "Completar partida N" y "Revisar precio de la partida N" (desplazan y enfocan la partida). |
| FR-007-06 | Si el back responde 409 `COTIZACION_INCOMPLETA`, entonces la interfaz DEBERÁ mostrar el mismo panel con los `pendientes` del back, aunque la interfaz no los hubiera detectado. |

### 4.3 Diálogo de compartir

| ID | Requisito |
|----|-----------|
| FR-007-07 | Cuando el usuario abra Compartir sin pendientes, la interfaz DEBERÁ pedir `GET /api/cotizaciones/{id}/compartido`. Si no existe o está `desactualizado`, DEBERÁ enviar `PUT` (que crea o actualiza conservando el token) y, en el segundo caso, mostrar "Actualizamos el enlace con tus últimos cambios". |
| FR-007-08 | El diálogo DEBERÁ armar el mensaje reemplazando en la plantilla `{cliente}`, `{folio}`, `{taller}`, `{total}` (con `formatearMxn` del `total` del API) y `{enlace}` (URL absoluta `https://<origen del front>/c/<token>`), y DEBERÁ mostrarlo en un área de texto editable de hasta 1000 caracteres, con contador. |
| FR-007-09 | Si al enviar el mensaje editado ya no contiene el enlace exacto, entonces la interfaz DEBERÁ agregarlo al final en una línea nueva y avisarlo con "Agregamos el enlace al final del mensaje". |
| FR-007-10 | Cuando el usuario toque "Enviar por WhatsApp", la interfaz DEBERÁ abrir `https://wa.me/?text=<encodeURIComponent(mensaje)>`, o `https://wa.me/52<número>?text=…` si escribió un número válido de 10 dígitos, con `window.open(url, "_blank", "noopener,noreferrer")`, como respuesta directa al toque (sin `await` previo, para que el navegador no lo bloquee). |
| FR-007-11 | El diálogo DEBERÁ ofrecer "Copiar enlace" y "Copiar mensaje" con la API del portapapeles y confirmación "Copiado", y "Más opciones" solo si existe `navigator.share`, con `{ title: "Cotización {folio}", text: mensaje sin el enlace, url: enlace }`. |
| FR-007-12 | El diálogo DEBERÁ mostrar el estado: "Enlace activo · vence el {fecha larga en es-MX} · {vistas} vistas (incluye vistas previas de WhatsApp)" y "Ver como cliente", que abre el enlace en una pestaña nueva. |
| FR-007-13 | Cuando el usuario elija "Dejar de compartir" y confirme, la interfaz DEBERÁ enviar `DELETE` y mostrar "El enlace dejó de funcionar". Cuando elija "Generar enlace nuevo" y confirme ("El enlace anterior dejará de funcionar"), DEBERÁ enviar `PUT` con `nuevoEnlace: true` y rehacer el mensaje con el enlace nuevo. |
| FR-007-14 | Mientras la cotización tenga enlace activo, la vista DEBERÁ mostrar la insignia "Compartida · vence {fecha}" y, si `desactualizado`, el aviso "Editaste la cotización después de compartirla. El cliente ve la versión anterior." con el botón "Actualizar enlace". |

### 4.4 Vista pública

| ID | Requisito |
|----|-----------|
| FR-007-15 | Cuando cualquiera abra `/c/[token]`, la interfaz DEBERÁ renderizar en el servidor la instantánea con: barra superior con el logo de Corte Limpio; título "Cotización" y folio; bloque "De" (taller, teléfono, correo, ciudad); bloque "Para" (cliente); fechas "Emitida el" y "Válida hasta el"; partidas (concepto, especificación, cantidad, precio unitario, importe); totales (subtotal, IVA con su tasa, total destacado); condiciones; y botón principal "Descargar PDF". |
| FR-007-16 | Si el taller tiene teléfono, la vista pública DEBERÁ mostrar "Escribir por WhatsApp" (`https://wa.me/52<teléfono>?text=Hola, vi la cotización {folio}`) y "Llamar" (`tel:+52<teléfono>`). |
| FR-007-17 | Si el token no tiene formato válido o el back responde 404, entonces la página DEBERÁ responder con estado 404 y mostrar "Este enlace ya no está disponible. Pide a tu proveedor que te lo vuelva a enviar.", sin detallar el motivo. |
| FR-007-18 | En menos de 640 px, cada partida DEBERÁ mostrarse como tarjeta y el botón "Descargar PDF" DEBERÁ quedar fijo abajo, sin tapar contenido. |

### 4.5 PDF membretado

| ID | Requisito |
|----|-----------|
| FR-007-19 | Cuando se solicite `/c/[token]/pdf`, el servidor DEBERÁ generar un PDF tamaño carta (612 × 792 pt, márgenes de 40 pt) y responder `application/pdf` con `Content-Disposition: attachment; filename="Cotizacion-{folio}.pdf"`. |
| FR-007-20 | El PDF DEBERÁ tener este diseño, en este orden. **Encabezado:** logo de Corte Limpio a la izquierda (140 pt de ancho) y, a la derecha, "COTIZACIÓN" en azul de marca `#0154d6` (Inter Bold 20 pt), folio y "Emitida el {fecha}" en `#646d78` (10 pt), con una línea azul de 2 pt debajo. **Bloques "De" y "Para"** en dos columnas con fondo `#ebf1fc` y texto `#111e2f`. **Tabla** con encabezado repetido en cada página (fondo `#111e2f`, texto blanco) y columnas #, Concepto y especificación, Cant., Precio unitario e Importe; renglones alternos blanco y `#f8f8f9`. La celda de concepto lleva el concepto en negritas y, debajo en 9 pt, "{medidas} · {línea} {acabado} · Vidrio {vidrio}" y "Vidrio {área} m² · Perfil {ml} ml". **Caja de totales** alineada a la derecha: Subtotal, IVA ({tasa} %) y Total en 14 pt negritas. **Línea de vigencia** "Precios válidos hasta el {fecha larga}." **Caja de condiciones**, si hay. |
| FR-007-21 | Cada página del PDF DEBERÁ llevar pie con "Corte Limpio · Cotización {folio} · Página {n} de {total}" y la leyenda "Documento informativo. No es un comprobante fiscal (CFDI).", en 8 pt `#646d78`. |
| FR-007-22 | El PDF DEBERÁ usar las fuentes Inter (Regular, SemiBold y Bold) incluidas en el repositorio y DEBERÁ formatear importes con `formatearMxn` y fechas en es-MX con la zona `America/Mexico_City`. |

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-007-01 | El navegador DEBERÁ hablar solo con el BFF y con `wa.me` (navegación, no `fetch`). El BFF DEBERÁ validar `Origin`, tamaño y cuerpo con `zod` `.strict()` en perfil, cliente y compartido. |
| NFR-007-02 | La interfaz no DEBERÁ enviar al BFF ni guardar (cookies, `localStorage`, `sessionStorage`, logs) el número de WhatsApp del cliente ni el mensaje editado. El BFF no DEBERÁ registrar tokens, mensajes ni datos del perfil. |
| NFR-007-03 | `/c/*` DEBERÁ quedar fuera de `esRutaPrivada` y no DEBERÁ leer ni renovar cookies de sesión. El módulo `server/publico/obtenerCotizacionPublica.ts` (`server-only`) DEBERÁ validar el token con `^[A-Za-z0-9_-]{43}$` antes de llamar al back, sin sesión y con tiempo máximo de 5 s. |
| NFR-007-04 | Las respuestas de `/c/*` DEBERÁN llevar `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow, noarchive`, `Referrer-Policy: no-referrer` y la CSP con nonce. La página DEBERÁ exportar `metadata.robots = { index: false, follow: false }`. |
| NFR-007-05 | Los metadatos de la vista pública (título y Open Graph) DEBERÁN contener solo "Cotización de {taller}" y "Consulta el detalle y descarga el PDF.", sin cliente, importes ni folio, porque WhatsApp los muestra en la vista previa del chat. |
| NFR-007-06 | El BFF DEBERÁ limitar `/c/*` a 60 solicitudes por IP del cliente final cada 5 minutos por instancia (primera IP de `x-forwarded-for` que entrega Amplify), con respuesta 429 y `Retry-After`. Es un límite de mejor esfuerzo, complementario a la regla del back. |
| NFR-007-07 | El PDF DEBERÁ generarse en el runtime de Node.js (`export const runtime = "nodejs"`), con `@react-pdf/renderer` en versión fija, en menos de 3 s p95 para 50 partidas, y DEBERÁ medir menos de 1 MB. |
| NFR-007-08 | La interfaz y el PDF no DEBERÁN recalcular importes: `precioUnitario`, `importe`, subtotal, IVA y total se muestran tal como vienen de la instantánea. La tasa de IVA se muestra como porcentaje (`ivaTasa × 100` solo para mostrarla, sin usarla en otros cálculos). |
| NFR-007-09 | El diálogo de compartir DEBERÁ ser un `dialog` accesible: foco inicial en el área del mensaje, foco atrapado, Escape cierra y el foco vuelve al botón Compartir; los botones tienen al menos 44 × 44 px. |
| NFR-007-10 | La vista pública DEBERÁ lograr LCP menor a 2.5 s en móvil 4G simulado (Lighthouse) y sin errores de axe. |
| NFR-007-11 | La reorganización en grupos de rutas no DEBERÁ cambiar ninguna URL existente; las pruebas de rutas de las specs 001 a 005 DEBERÁN seguir en verde. |

## 5.1 Requisitos heredados

Se heredan todos los NFR transversales del front y los de las specs 004 y 005. La vista pública es la única página sin sesión además de `/sesion-cerrada`.

## 6. Criterios de aceptación

| ID | Requisitos | Dado / Cuando / Entonces |
|----|------------|--------------------------|
| CA-007-01 | FR-007-01 a 03 | Un usuario sin perfil lo llena desde Compartir, guarda y regresa a la cotización con el diálogo abierto; `?volver=https://evil.com` se ignora. |
| CA-007-02 | FR-007-02 | La plantilla sin `{enlace}` muestra el error y no se guarda. |
| CA-007-03 | FR-007-05, 06 | Con una partida incompleta y sin cliente, Compartir muestra el panel con ambos pendientes y sus acciones; si el back responde 409 con otro pendiente, el panel lo muestra. |
| CA-007-04 | FR-007-07, 08 | Al abrir Compartir sin enlace, se crea uno y el mensaje trae cliente, folio, taller, total formateado y la URL `/c/<token>`. |
| CA-007-05 | FR-007-09, 10 | Si el usuario borra el enlace del mensaje y envía, la URL de WhatsApp contiene el enlace al final; con número 55 1234 5678 abre `https://wa.me/525512345678?text=…`. |
| CA-007-06 | NFR-007-02 | Ninguna solicitud al BFF contiene el número ni el mensaje (MSW inspecciona todas las solicitudes). |
| CA-007-07 | FR-007-13 | "Generar enlace nuevo" cambia el token en el mensaje; "Dejar de compartir" deja la insignia apagada. |
| CA-007-08 | FR-007-14 | Tras editar una partida, la vista muestra el aviso de desactualizado y "Actualizar enlace" lo quita. |
| CA-007-09 | FR-007-15, 16, NFR-007-04, 05 | En Playwright sin sesión, `/c/<token>` muestra la instantánea; las respuestas llevan `noindex`, `no-referrer` y `no-store`; el `<title>` y `og:*` no contienen el cliente ni importes. |
| CA-007-10 | FR-007-17 | Tokens mal formados, revocados o inexistentes muestran la misma página 404. |
| CA-007-11 | FR-007-19 a 22 | El PDF de una cotización de 3 partidas tiene una página, el nombre `Cotizacion-CL-XXXXXXXX.pdf`, el texto (extraído con `pdf-parse` en la prueba) contiene folio, cliente, taller, cada importe tal cual del API y la leyenda de CFDI. |
| CA-007-12 | FR-007-20, NFR-007-07 | El PDF de 50 partidas tiene encabezado de tabla en cada página, numeración "Página n de m", pesa < 1 MB y se genera en < 3 s p95. |
| CA-007-13 | NFR-007-06 | La solicitud 61 de una IP en 5 minutos a `/c/*` responde 429. |
| CA-007-14 | NFR-007-08 | Las pruebas comprueban que los importes pintados en la página y el PDF son idénticos a los de la instantánea simulada, incluido un caso donde `precioUnitario × cantidad ≠ importe` por redondeo. |
| CA-007-15 | NFR-007-09, 10 | axe sin violaciones en el diálogo y en la vista pública; Lighthouse móvil con LCP < 2.5 s. |
| CA-007-16 | NFR-007-11 | Todas las rutas existentes responden igual tras mover a `(app)`. |
| CA-007-17 | FR-007-10 | En un Android y un iPhone reales, "Enviar por WhatsApp" abre la app de WhatsApp con el mensaje (evidencia en T-016). |

## 7. Preguntas abiertas

- ¿El cliente final debería poder aceptar la cotización desde la vista pública? Spec futura.
- ¿Imprimir desde la vista pública además del PDF? La hoja de estilos de impresión queda como mejora si sobra tiempo; no es requisito.
