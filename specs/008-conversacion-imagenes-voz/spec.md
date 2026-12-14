# Spec 008: Cotización conversacional con imágenes y dictado por voz (interfaz)

- **ID:** 008-conversacion-imagenes-voz
- **Estado:** Imágenes en conversación validadas manualmente en producción el 2026-12-14; smoke autenticado y verificación en dispositivos reales (T-014) pendientes. El PR #27 sincronizó el contrato 0.8.0 y amplió los plazos del cliente para imágenes.
- **Fecha:** 2026-12-13
- **Depende de:** spec 005 del front desplegada y spec 008 del back desplegada (cargas, mensajes y borrador con imágenes).
- **Repos afectados:** front (compositor, chat, carga de imágenes y dictado) · back (dueño del contrato, de la conversación y de los requisitos del API, spec 008)

## 1. Contexto

La cotización deja de ser "una instrucción y listo":

- **En `/cotizar`**, el aluminero describe el trabajo **escribiendo, dictando por voz o con hasta 3 fotos**, como un croquis con medidas, la nota del cliente o el hueco de la ventana.
- **En la cotización**, un panel **"Seguir cotizando"** muestra la conversación con el copiloto. El aluminero puede seguir mandando mensajes ("agrega un cancel de baño…", "la ventana de la cocina es de 1.80"), cada uno con hasta 3 fotos.
- **Cada respuesta** del copiloto llega con un texto corto y con los cambios aplicados a las partidas. La interfaz los resalta y permite **deshacerlos**.

El **dictado** usa la Web Speech API nativa del navegador (`SpeechRecognition`, `es-MX`). El texto dictado aparece en el campo para revisarlo y **nunca se envía solo**.

## 2. Alcance

### Dentro

- Componente compositor reutilizable (texto, adjuntar imágenes, cámara en móvil, micrófono y enviar) en `/cotizar` y en la cotización.
- Preparación de imágenes en el navegador: orientación, reducción a 1568 px, reconversión a JPEG (quita EXIF y GPS) y tope de 1.5 MB.
- Carga de imágenes por el BFF (`POST /api/cargas/imagenes`), que pide la firma al back y sube a S3 desde el servidor.
- Panel "Seguir cotizando" con historial, burbujas, chips de cambios, resaltado de partidas cambiadas y "Deshacer cambios".
- Dictado con Web Speech API: estados, errores, aviso de privacidad y ocultamiento donde no exista.
- Cambios en encabezados: `Permissions-Policy` con `microphone=(self)` solo en rutas de cotización, e `img-src` con `blob:` para las miniaturas.
- BFF de cargas y mensajes; copia del contrato y tipos regenerados.

### Fuera

- Dictado en Firefox o en navegadores sin Web Speech API (se oculta el botón).
- Guardar o mostrar las imágenes en el historial (el back no las guarda; el historial dice "2 imágenes").
- Respuestas en streaming, archivos que no sean imágenes y video.

## 3. Actores y glosario

| Término | Significado |
|---------|-------------|
| Compositor | Barra para escribir el mensaje: área de texto, botón Adjuntar (clip), botón Cámara (solo en dispositivos táctiles), botón Dictar (micrófono) y botón Enviar. |
| Imagen preparada | Archivo reconvertido en el navegador: JPEG, lado mayor de 1568 px como máximo, sin metadatos, ≤ 1.5 MB. |
| Turno | Mensaje del usuario y respuesta del copiloto (ver spec 008 del back). |
| Chips de cambios | Etiquetas bajo la respuesta: "Agregó la partida 3", "Cambió la partida 1", "Quitó una partida". |

## 4. Requisitos funcionales (EARS)

### 4.1 Compositor e imágenes

| ID | Requisito |
|----|-----------|
| FR-008-01 | El compositor DEBERÁ ofrecer un área de texto de hasta 2000 caracteres con contador desde 1800, Adjuntar (`accept="image/jpeg,image/png,image/webp"`, múltiple), Cámara en dispositivos táctiles (`capture="environment"`), Dictar (si hay soporte) y Enviar. |
| FR-008-02 | Cuando el usuario elija imágenes, la interfaz DEBERÁ aceptar como máximo 3 por mensaje. Si elige más, DEBERÁ tomar las primeras y avisar "Puedes adjuntar hasta 3 imágenes por mensaje". |
| FR-008-03 | Por cada imagen, la interfaz DEBERÁ prepararla: leerla con `createImageBitmap(archivo, { imageOrientation: "from-image" })`; reducirla para que su lado mayor sea de 1568 px como máximo (sin ampliar); dibujarla sobre fondo blanco; y exportarla con `toBlob("image/jpeg", 0.85)`, reintentando con 0.7 y 0.55 si pesa más de 1.5 MB. |
| FR-008-04 | Si una imagen no se puede leer (por ejemplo, HEIC no soportado por el navegador) o sigue pesando más de 1.5 MB, entonces la interfaz DEBERÁ mostrar en su miniatura "No pudimos usar esta imagen. Prueba con otra foto o una captura de pantalla" y no DEBERÁ subirla. |
| FR-008-05 | Cuando una imagen quede preparada, la interfaz DEBERÁ subirla de inmediato a `POST /api/cargas/imagenes` (una por solicitud, `multipart/form-data`) y mostrar en su miniatura (URL `blob:`) el estado subiendo, lista o error, con "Quitar" (`aria-label` "Quitar imagen N") y "Reintentar" si falló. |
| FR-008-06 | Mientras haya imágenes subiendo, el botón Enviar DEBERÁ estar deshabilitado con el texto "Subiendo imágenes…". Enviar se habilita cuando hay texto (sin contar espacios) o al menos una imagen lista. |
| FR-008-07 | Cuando el usuario envíe, la interfaz DEBERÁ mandar el texto y los `id` de las imágenes listas y DEBERÁ liberar las URL `blob:` (`URL.revokeObjectURL`) al terminar. |
| FR-008-08 | En escritorio, Enter DEBERÁ enviar y Shift+Enter insertar salto de línea; en dispositivos táctiles, Enter DEBERÁ insertar salto de línea y solo el botón envía. |

### 4.2 Borrador inicial

| ID | Requisito |
|----|-----------|
| FR-008-09 | En `/cotizar`, el formulario existente DEBERÁ usar el compositor, permitiendo crear el borrador solo con imágenes (texto vacío), con el campo Cliente opcional que ya existe. |

### 4.3 Conversación

| ID | Requisito |
|----|-----------|
| FR-008-10 | Cuando el usuario abra una cotización, la interfaz DEBERÁ mostrar el panel "Seguir cotizando". Debajo de las partidas en móvil, y en una columna lateral de 380 px a partir de 1024 px. Llevará el historial de `GET /api/cotizaciones/{id}/mensajes` y el compositor al final. |
| FR-008-11 | Cada turno DEBERÁ mostrarse como una burbuja del usuario (texto e indicador "N imágenes" con ícono, sin miniaturas) y una burbuja del copiloto (respuesta y chips de cambios), con la hora en es-MX. |
| FR-008-12 | Mientras el turno está en proceso, la interfaz DEBERÁ mostrar en la burbuja del copiloto un indicador animado con textos por tiempo transcurrido: "Leyendo tu mensaje…" (0 s), "Revisando las imágenes…" (a los 3 s, solo si hay imágenes) y "Actualizando partidas…" (a los 8 s). Además, DEBERÁ deshabilitar el compositor. |
| FR-008-13 | Cuando el turno termine, la interfaz DEBERÁ reemplazar la cotización en pantalla por la del API y resaltar 3 s las partidas agregadas o actualizadas (sin animación si `prefers-reduced-motion`). También DEBERÁ mostrar "Deshacer cambios" mientras no haya otro turno ni otra edición. |
| FR-008-14 | Cuando el usuario toque "Deshacer cambios", la interfaz DEBERÁ reenviar con el `PUT` de partidas existente la lista de partidas guardada en memoria justo antes del turno y avisar "Restauramos las partidas anteriores. El mensaje queda en el historial." |
| FR-008-15 | La interfaz DEBERÁ mostrar "Turno {n} de 30". Al llegar a 30, o si el back responde 409 `CONVERSACION_LLENA`, DEBERÁ deshabilitar el compositor con "Esta cotización llegó al máximo de mensajes. Puedes seguir editando las partidas a mano." |
| FR-008-16 | Si la cotización está archivada, entonces el panel DEBERÁ mostrar el historial sin compositor y el texto "Restaura la cotización para seguir cotizando". |

### 4.4 Errores del turno

| ID | Requisito |
|----|-----------|
| FR-008-17 | Si el back responde 400 `IMAGEN_INVALIDA`, entonces la interfaz DEBERÁ marcar esa imagen con "Esta imagen ya no es válida; vuelve a adjuntarla" y conservar el texto del mensaje. |
| FR-008-18 | Si el back responde 409 `COTIZACION_EN_CONFLICTO`, entonces la interfaz DEBERÁ recargar cotización e historial, conservar el texto escrito y avisar "La cotización cambió en otra pestaña. Revisa y vuelve a enviar." |
| FR-008-19 | Si el back responde 503 o la red falla, entonces la interfaz DEBERÁ ofrecer "Reintentar", que reenvía con el **mismo** `Idempotency-Key`. Si el usuario cambia el texto o las imágenes, DEBERÁ generar una clave nueva. |
| FR-008-20 | Si el back responde 429, entonces la interfaz DEBERÁ mostrar "Llegaste al límite de mensajes por hora. Intenta en {minutos} min" con `Retry-After`, y si responde 422, DEBERÁ mostrar el mensaje de contenido no permitido existente. |

### 4.5 Dictado por voz

| ID | Requisito |
|----|-----------|
| FR-008-21 | Donde exista `window.SpeechRecognition` o `window.webkitSpeechRecognition`, el compositor DEBERÁ mostrar el botón Dictar (ícono de micrófono, `aria-label` "Dictar mensaje", `aria-pressed`). Donde no exista, no DEBERÁ mostrarlo. |
| FR-008-22 | La primera vez que el usuario toque Dictar, la interfaz DEBERÁ mostrar el aviso: "El dictado lo hace tu navegador. En Chrome y Edge el audio se procesa en los servidores de Google o Microsoft; en Safari, en los de Apple. Corte Limpio no recibe audio, solo el texto que envíes." con "Entendido". Guardará solo la bandera `cl.avisoDictado = "1"` en `localStorage`. |
| FR-008-23 | Cuando el usuario active Dictar, la interfaz DEBERÁ iniciar el reconocimiento con `lang = "es-MX"`, `interimResults = true` y `continuous = false`, mostrar el botón en rojo con "Escuchando…" y el texto provisional en gris dentro de una región `aria-live="polite"`. |
| FR-008-24 | Cuando llegue un resultado final, la interfaz DEBERÁ insertarlo en la posición del cursor del área de texto, con un espacio antes si hace falta, sin enviar el mensaje. |
| FR-008-25 | Cuando el usuario toque de nuevo el botón, pasen 60 s o el navegador termine el reconocimiento, la interfaz DEBERÁ detenerlo (`stop()`) y volver al estado inicial. |
| FR-008-26 | Si el reconocimiento falla, entonces la interfaz DEBERÁ mostrar el mensaje que corresponda: `not-allowed` / `service-not-allowed` → "Permite el uso del micrófono para dictar"; `no-speech` → "No escuchamos nada. Intenta de nuevo"; `network` → "El dictado necesita conexión a internet"; `audio-capture` → "No encontramos un micrófono"; cualquier otro → "No se pudo dictar. Escribe tu mensaje". |

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-008-01 | El navegador DEBERÁ hablar solo con el BFF: las imágenes suben al BFF y el BFF las sube a S3 con el POST prefirmado. `connect-src` de la CSP no DEBERÁ cambiar. |
| NFR-008-02 | El BFF de cargas DEBERÁ validar `Origin`, `Content-Length` ≤ 1 600 000, un solo archivo de hasta 1 572 864 bytes, tipo declarado en la lista y firma de bytes coherente (JPEG, PNG, WebP), antes de pedir la firma al back. Si no cumple, DEBERÁ responder 400 sin llamar al back. |
| NFR-008-03 | El BFF DEBERÁ subir a S3 con `fetch` y `FormData`, con los `campos` de la firma en el orden recibido y el archivo al final, con tiempo máximo de 15 s, y DEBERÁ responder `{ id }` solo si S3 responde 204. |
| NFR-008-04 | El BFF de mensajes DEBERÁ exigir `Idempotency-Key`, validar el cuerpo con `zod` `.strict()` (texto ≤ 2000, `imagenes` ≤ 3 ULID únicos, al menos uno de los dos, ≤ 8 KB) y usar un tiempo máximo de 29 s hacia el back. |
| NFR-008-05 | La interfaz no DEBERÁ guardar imágenes, texto de mensajes ni transcripciones en `localStorage`, `sessionStorage`, IndexedDB ni logs; el único dato persistente es la bandera del aviso de dictado. |
| NFR-008-06 | `Permissions-Policy` DEBERÁ ser `camera=(), microphone=(self), geolocation=()` solo en `/cotizar` y `/cotizaciones/*`, y `camera=(), microphone=(), geolocation=()` en el resto (incluida la vista pública). `img-src` de la CSP DEBERÁ agregar `blob:`. |
| NFR-008-07 | La preparación de imágenes DEBERÁ correr sin bloquear la interfaz más de 200 ms por imagen en un teléfono de gama media. DEBERÁ usar `OffscreenCanvas` si existe y, si no, `canvas`, y liberar los `ImageBitmap` con `close()`. |
| NFR-008-08 | Todos los botones del compositor DEBERÁN medir al menos 44 × 44 px, tener `aria-label` y foco visible. El historial DEBERÁ ser una lista (`role="log"`, `aria-live="polite"`) que anuncia la respuesta nueva. |
| NFR-008-09 | El panel DEBERÁ conservar la posición: al llegar un turno nuevo, desplazar el historial al final solo si el usuario ya estaba al final. |
| NFR-008-10 | El módulo de dictado DEBERÁ aislar la Web Speech API detrás de un puerto (`ReconocedorVoz`) para probarlo con un doble que emita eventos reales de la interfaz (`result`, `error`, `end`), sin simular el navegador completo. |
| NFR-008-11 | La interfaz no DEBERÁ calcular importes: después de cada turno o de deshacer, pinta lo que devuelve el API. |

## 5.1 Requisitos heredados

Se heredan todos los NFR transversales del front y los de las specs 001, 004 y 005.

## 6. Criterios de aceptación

| ID | Requisitos | Dado / Cuando / Entonces |
|----|------------|--------------------------|
| CA-008-01 | FR-008-02 a 04 | Elegir 4 imágenes toma 3 y avisa; una foto de 4032 × 3024 px queda en 1568 × 1176 JPEG ≤ 1.5 MB sin EXIF (prueba en navegador con Playwright y una foto con GPS de prueba); un HEIC en Chrome muestra el error. |
| CA-008-02 | FR-008-05, 06, NFR-008-02, 03 | Con MSW, la subida muestra subiendo y luego lista; Enviar se deshabilita mientras sube; el BFF rechaza un `.txt` renombrado a `.jpg` sin llamar al back; con S3 simulado devolviendo 403, la miniatura queda en error con Reintentar. |
| CA-008-03 | FR-008-09 | En `/cotizar`, un borrador solo con una imagen se crea y navega a la cotización. |
| CA-008-04 | FR-008-10 a 13 | Al enviar "agrega un cancel de baño…", aparece el indicador, luego la respuesta con el chip "Agregó la partida 3" y la partida 3 resaltada. |
| CA-008-05 | FR-008-14 | "Deshacer cambios" reenvía las partidas previas y la cotización vuelve a los totales anteriores del API. |
| CA-008-06 | FR-008-15, 16 | Con 30 turnos o archivada, el compositor no está disponible y se ve el texto correspondiente. |
| CA-008-07 | FR-008-17 a 20 | Cada error del back (400 imagen, 409 conflicto, 409 llena, 422, 429 con `Retry-After`, 503) muestra su mensaje; Reintentar tras 503 envía la misma `Idempotency-Key`. |
| CA-008-08 | FR-008-21 a 26, NFR-008-10 | Con el doble de `ReconocedorVoz`: el aviso aparece solo la primera vez; un resultado final se inserta en el cursor sin enviar; a los 60 s se detiene; cada código de error muestra su texto; sin soporte, no hay botón. |
| CA-008-09 | NFR-008-05 | Tras una conversación con imágenes y dictado, `localStorage` solo contiene `cl.avisoDictado` y no hay datos en `sessionStorage` ni IndexedDB. |
| CA-008-10 | NFR-008-06 | Las respuestas de `/cotizaciones/x` llevan `microphone=(self)` y las de `/`, `/catalogo` y `/c/x` llevan `microphone=()`; la CSP incluye `img-src 'self' data: blob:`. |
| CA-008-11 | NFR-008-08, 09 | axe sin violaciones en el panel y el compositor; el historial no salta si el usuario está leyendo arriba. |
| CA-008-12 | FR-008-21 a 25 | En Chrome Android y Safari iOS reales, dictar "ventana corrediza de uno cincuenta por uno veinte" llena el campo (evidencia en T-014). |

## 7. Preguntas abiertas

- ¿Ofrecer dictado en Firefox con transcripción en el back? Spec futura (Amazon Transcribe, pago por uso).
- ¿Permitir pegar imágenes con Ctrl+V en escritorio? Mejora menor; no es requisito de esta spec.
