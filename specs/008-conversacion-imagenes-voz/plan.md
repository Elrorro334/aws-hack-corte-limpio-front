# Plan 008: Cotización conversacional con imágenes y dictado por voz (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Implementado y desplegado; verificación en dispositivos reales pendiente.

## 1. Resumen técnico

Hay tres piezas nuevas en un módulo `src/modules/conversacion/`:

- **Compositor reutilizable** (`/cotizar` y la cotización), con:
  - un pipeline de imágenes en el navegador: preparar y subir al BFF;
  - un dictado detrás del puerto `ReconocedorVoz`.
- **Panel de conversación**, con historial, turno en proceso, resaltado y deshacer.
- **BFF de cargas.** Recibe una imagen por solicitud, valida los bytes, pide la firma al back y sube a S3 desde el servidor, así que el navegador nunca habla con S3. El BFF de mensajes reenvía el turno al back.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas | `(app)/cotizar/page.tsx` usa `Compositor`. `(app)/cotizaciones/[id]/page.tsx` pide en paralelo cotización e historial (`Promise.all`) y entrega ambos a `VistaCotizacion` + `PanelConversacion`. | FR-008-09, 10 |
| Domain (`modules/conversacion/domain`) | `Turno`, `CambiosTurno`, `textoChips(cambios, partidasAntes, partidasDespues)` (numeración visible), `limitesImagen` (1568 px, 1.5 MB, 3 por mensaje), `dimensionesObjetivo(ancho, alto)` (sin ampliar), `firmaImagen(bytes)` (JPEG, PNG, WebP; compartida con el BFF), `mensajeErrorDictado(codigo)`, `fasesProgreso(segundos, conImagenes)`. | FR-008-02, 03, 11, 12, 26 |
| Application | Puertos `ConversacionGateway` (`listar`, `enviar(texto, ids, clave)`), `CargasGateway` (`subir(blob) → id`), `PreparadorImagen` (`preparar(file) → Blob`), `ReconocedorVoz` (`iniciar`, `detener` y eventos). Casos de uso `enviarMensaje` (con clave de idempotencia estable por contenido y reintento), `deshacerTurno` (reusa `actualizarPartidas`). | FR-008-05 a 07, 14, 17 a 20, NFR-008-10 |
| Infrastructure | `HttpConversacionGateway`, `HttpCargasGateway` (`FormData` hacia `/api/cargas/imagenes`), `PreparadorImagenCanvas` (`createImageBitmap`, `OffscreenCanvas`/`canvas`, `toBlob`, reintentos de calidad), `ReconocedorVozNavegador` (adaptador de `SpeechRecognition`/`webkitSpeechRecognition`). | FR-008-03, 21 a 25, NFR-008-07 |
| UI (`modules/conversacion/ui`) | `Compositor` (área de texto autoajustable, `BotonAdjuntar`, `BotonCamara`, `BotonDictar`, `BotonEnviar`, `MiniaturasImagenes`), `AvisoDictado`, `PanelConversacion`, `BurbujaUsuario`, `BurbujaCopiloto`, `IndicadorTurno`, `ChipsCambios`, `BotonDeshacer`, `ContadorTurnos`. Hooks `useCompositor`, `useImagenes`, `useDictado` y `useConversacion`. `VistaCotizacion` recibe `partidasResaltadas`. | FR-008-01 a 26, NFR-008-08, 09 |
| BFF | `api/cargas/imagenes/route.ts` (POST `multipart/form-data`: `Origin`, `Content-Length`, `request.formData()`, un archivo, `firmaImagen`, `POST /v1/cargas/imagenes` con un elemento y subida a S3 con `fetch` + `FormData`). `api/cotizaciones/[id]/mensajes/route.ts` (GET y POST con `Idempotency-Key`, `zod` `.strict()` y 29 s). `clienteBackend`: tipos nuevos y `timeoutMs` por llamada. | NFR-008-01 a 04 |
| Seguridad | `encabezados.ts`: `permissionsPolicy(pathname)` y `img-src 'self' data: blob:`. El middleware usa la ruta para elegir la política. | NFR-008-06 |

## 3. Modelo de datos

Sin almacenamiento:

- Texto del compositor e imágenes preparadas: estado del componente, con URL `blob:` liberadas al enviar o quitar.
- Partidas previas al turno: en memoria, para "Deshacer".
- Bandera `cl.avisoDictado` en `localStorage`: no es un dato personal.

## 4. Contrato

Copia exacta del contrato 0.8.0 del backend en el PR #27. Endpoints: `solicitarCargasImagenes`, `enviarMensaje`, `listarMensajes` y `generarBorrador` con `imagenes`. El cliente espera hasta 30 s para un borrador con imágenes y hasta 40 s para la carga completa, incluidas la firma y la subida a S3. El borrador de solo texto conserva el plazo anterior.

## 5. Notas de compatibilidad

| Navegador | Imágenes | Dictado |
|-----------|----------|---------|
| Chrome / Edge (Android y escritorio) | Sí (`createImageBitmap` con orientación) | Sí (`webkitSpeechRecognition` / `SpeechRecognition`, servicio en línea) |
| Safari iOS 14.5+ / macOS | Sí; las fotos HEIC de la galería suelen entregarse como JPEG | Sí (`webkitSpeechRecognition`) |
| Firefox | Sí | No: el botón se oculta |
| Samsung Internet | Sí | Sí, según versión (se detecta, no se supone) |

## 6. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ☑ | Las firmas de S3 son temporales y las emite el back. |
| P2 Todo en AWS | ☑ | S3 y Bedrock en el back; el dictado lo provee el navegador del usuario (documentado en ADR-0014 del back). |
| P3 Serverless pago por uso | ☑ | Sin recursos nuevos en el front. |
| P4 Región us-east-2 | ☑ | Sin cambios. |
| P5 IaC con CDK | ☑ | Bucket en el CDK del back. |
| P6 Spec antes que código | ☑ | Esta spec y la del back. |
| P7 La IA propone, el sistema calcula | ☑ | Se pintan importes del API después de cada turno. |
| P8 Commits pequeños | ☑ | Una tarea por commit. |
| P9 Contrato primero | ☑ | T-001. |
| P10 Simplicidad | ☑ | Dictado nativo; sin librerías de imagen. |
| P11 Clean Architecture | ☑ | Módulo `conversacion`; Web Speech y canvas detrás de puertos. |
| P12 Calidad ≥ 90 % | ☑ | Vitest + MSW, Playwright con imágenes reales, StrykerJS. |
| P13 Seguridad fintech / OWASP | ☑ | Matriz 6.1. |
| P14 Escalable y caché en servidor | ☑ | BFF sin estado. |
| P15 Ramas; solo `main` despliega | ☑ | `feature/008-conversacion-imagenes-voz`, después del back. |

## 6.1 Matriz OWASP Top 10:2025 y OWASP LLM

| Riesgo | Control en esta spec |
|--------|----------------------|
| A01 Broken Access Control | El BFF usa la sesión de la cookie; el back liga cada carga al usuario. |
| A02 Security Misconfiguration | Micrófono permitido solo en rutas de cotización; CSP con `blob:` solo en `img-src`. |
| A03 Software Supply Chain Failures | Sin dependencias nuevas. |
| A04 Cryptographic Failures | TLS; la firma de S3 nunca llega al navegador. |
| A05 Injection | `zod` `.strict()`; React escapa respuestas del copiloto; sin `dangerouslySetInnerHTML`. |
| A06 Insecure Design | Topes de 3 imágenes, 1.5 MB, 2000 caracteres y 30 turnos; dictado nunca envía solo. |
| A07 Authentication Failures | Rutas privadas con renovación ante 401. |
| A08 Software or Data Integrity Failures | Idempotencia estable por contenido; deshacer con el `PUT` existente. |
| A09 Security Logging and Alerting Failures | El BFF no registra texto, imágenes ni transcripciones. |
| A10 Mishandling of Exceptional Conditions | Errores por imagen y por turno, con reintento seguro. |
| LLM01 Prompt Injection | El back trata texto e imágenes como datos; el front muestra la respuesta como texto plano. |
| LLM02 Sensitive Information Disclosure | EXIF y GPS se eliminan al reconvertir; aviso de privacidad del dictado. |
