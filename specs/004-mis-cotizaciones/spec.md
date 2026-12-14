# Spec 004: Mis cotizaciones (interfaz del gestor e historial por usuario)

- **ID:** 004-mis-cotizaciones
- **Estado:** Historial con dos cuentas validado manualmente en producción el 2026-12-14; E2E completo (T-013) y smoke autenticado pendientes.
- **Fecha:** 2026-12-13
- **Repos afectados:** front (consumidor) · back (dueño del contrato y de los requisitos del API, spec 004)

## 1. Contexto

Hoy la aplicación tiene una sola pantalla útil: describir un trabajo y ver la cotización recién generada. Si el usuario pierde el enlace, pierde la cotización. Esta spec convierte la aplicación en un gestor personal: al entrar, el usuario ve sus cotizaciones de la más reciente a la más antigua, con cliente, total, estado y pendientes a la vista; puede abrirlas, retomarlas, archivarlas y restaurarlas; y tiene una navegación fija entre "Mis cotizaciones" y "Nueva cotización". Los requisitos del API están en la spec 004 del backend.

## 2. Alcance

### Dentro

- Página `/cotizaciones` con la lista paginada ("Cargar más") de las cotizaciones del usuario.
- Pestañas "Activas" y "Archivadas".
- Tarjeta por cotización con cliente o "Sin cliente", descripción corta, fecha relativa y absoluta, total en MXN, número de partidas y aviso de pendientes.
- Acciones archivar (sin diálogo, con "Deshacer" porque es reversible) y restaurar, con estado de carga.
- Primera página renderizada en el servidor; `loading.tsx` con esqueleto y `error.tsx` con reintento.
- Encabezado con navegación ("Mis cotizaciones", "Nueva cotización") y cierre de sesión.
- Inicio (`/`) y retorno tras iniciar sesión dirigidos a `/cotizaciones`.
- Vista de una cotización: aviso de archivada, edición deshabilitada y botón "Restaurar".
- Estados vacío, carga y error con reintento.
- Route handlers del BFF `GET /api/cotizaciones` y `PUT /api/cotizaciones/[id]/archivo`.
- Copia del contrato 0.3.0 y tipos regenerados.
- Paleta de marca del logo aplicada en **todo** el front (páginas existentes incluidas): tokens en `globals.css` y logo en el encabezado.

### Fuera

- Búsqueda, filtros por fecha o cliente y ordenamientos alternos.
- Borrado físico, duplicar, exportar a PDF o compartir.
- Paneles de métricas.
- Modo oscuro.
- Multi-taller y roles.

## 3. Actores y glosario

| Término | Significado |
|---------|-------------|
| Usuario | Persona con sesión válida en el BFF (cookies `__Host-`). |
| Lista | Página `/cotizaciones` con los resúmenes que devuelve el back. |
| Tarjeta | Elemento de la lista que representa un `ResumenCotizacion`. |
| Archivada | Cotización oculta de "Activas", visible en "Archivadas", solo lectura. |
| Cursor | Texto opaco del back; el front lo reenvía tal cual y nunca lo interpreta. |

## 4. Requisitos funcionales (EARS)

| ID | Requisito |
|----|-----------|
| FR-004-01 | Cuando un usuario con sesión abra `/cotizaciones`, la interfaz DEBERÁ mostrar sus cotizaciones activas en el orden que devuelve el API, 20 por página. |
| FR-004-02 | La interfaz DEBERÁ mostrar en cada tarjeta: cliente o "Sin cliente", descripción corta, fecha de creación (relativa y absoluta en zona `America/Mexico_City`), total con `formatearMxn`, número de partidas y, si `partidasPendientes > 0`, un aviso "N por completar". |
| FR-004-03 | Cuando el usuario seleccione una tarjeta, la interfaz DEBERÁ navegar a `/cotizaciones/{id}`. |
| FR-004-04 | Mientras exista `siguienteCursor`, la interfaz DEBERÁ mostrar "Cargar más" y, al activarlo, DEBERÁ agregar la página siguiente al final sin duplicar tarjetas. |
| FR-004-05 | Cuando el usuario cambie a la pestaña "Archivadas", la interfaz DEBERÁ pedir la lista con `archivadas=true` y DEBERÁ reflejar la pestaña en la URL (`?vista=archivadas`). |
| FR-004-06 | Si la lista está vacía, entonces la interfaz DEBERÁ mostrar un estado vacío con la acción "Crear mi primera cotización" en "Activas" y un texto informativo en "Archivadas". |
| FR-004-07 | Cuando el usuario active "Archivar" en una tarjeta activa, la interfaz DEBERÁ llamar al BFF sin pedir confirmación (la acción es reversible), quitar la tarjeta de "Activas" al recibir éxito y mostrar durante 8 s un aviso "Cotización archivada" con la acción "Deshacer" que la restaura. |
| FR-004-08 | Cuando el usuario active "Restaurar" en una tarjeta archivada o en la vista de una cotización archivada, la interfaz DEBERÁ llamar al BFF y reflejar el cambio al recibir éxito. |
| FR-004-09 | Mientras una cotización esté archivada, la vista `/cotizaciones/{id}` DEBERÁ mostrar el aviso "Cotización archivada", deshabilitar la edición de partidas y ofrecer "Restaurar". |
| FR-004-10 | La interfaz DEBERÁ mostrar en todas las páginas privadas un encabezado con "Mis cotizaciones", "Nueva cotización" y "Cerrar sesión", marcando la sección actual con `aria-current="page"`. |
| FR-004-11 | Cuando el usuario abra `/` o termine de iniciar sesión sin `returnTo` válido, la interfaz DEBERÁ llevarlo a `/cotizaciones`. |
| FR-004-12 | Cuando se genere un borrador nuevo, la interfaz DEBERÁ mantener el comportamiento actual (navegar a `/cotizaciones/{id}`) y la lista DEBERÁ incluirlo la próxima vez que se cargue. |
| FR-004-13 | Si la carga de la lista o una acción falla, entonces la interfaz DEBERÁ mostrar el mensaje genérico de `AvisoError` con `solicitudId` y la acción "Reintentar", sin perder las tarjetas ya cargadas. |

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-004-01 | El navegador DEBERÁ hablar solo con el BFF del mismo origen (`/api/cotizaciones`, `/api/cotizaciones/{id}/archivo`); el BFF DEBERÁ reenviar al back solo `limite`, `cursor` y `archivadas` validados con `zod` estricto y DEBERÁ responder 400 ante cualquier otro parámetro sin llamar al back. |
| NFR-004-02 | Si un `PUT /api/cotizaciones/{id}/archivo` trae un `Origin` distinto del propio, entonces el BFF DEBERÁ responder 403; si trae un cuerpo distinto de `{ archivada: boolean }`, mayor a 1 KB o un `id` que no sea ULID, entonces DEBERÁ responder 400; en ambos casos sin llamar al back. |
| NFR-004-03 | El BFF DEBERÁ responder la lista y el archivo con `Cache-Control: private, no-store`, y no DEBERÁ usar `unstable_cache`, `fetch` con caché ni etiquetas para datos del usuario. |
| NFR-004-04 | La interfaz DEBERÁ renderizar cliente y descripción como texto, nunca como HTML (sin `dangerouslySetInnerHTML`). |
| NFR-004-05 | Las páginas `/cotizaciones` y `/cotizaciones/{id}` DEBERÁN renderizarse dinámicamente con el nonce de la CSP; ningún script DEBERÁ quedar sin nonce y la página DEBERÁ hidratar sin violaciones de CSP en producción. |
| NFR-004-06 | Los enlaces internos a páginas privadas DEBERÁN usar `Link` de Next.js y los enlaces a `/api/auth/*` DEBERÁN ser `<a>` comunes, para que ningún prefetch inicie el flujo de inicio de sesión. |
| NFR-004-07 | Si el BFF recibe 401 del back, entonces DEBERÁ intentar una sola renovación de sesión y, si falla, la interfaz DEBERÁ llevar a `/sesion-cerrada` sin mostrar la lista. |
| NFR-004-08 | La interfaz DEBERÁ cumplir WCAG 2.2 AA en la lista: elementos semánticos (`a`, `button`, `nav`) en vez de `div` con rol; las vistas "Activas" y "Archivadas" como enlaces con `aria-current="page"`; foco visible; objetivos táctiles de al menos 44 × 44 px; contraste de 4.5:1 (texto secundario no más claro que `slate-600`); pendientes indicados con texto y no solo con color; íconos SVG decorativos con `aria-hidden` y sin emojis; tarjetas nuevas y el aviso de "Deshacer" anunciados con `aria-live="polite"`; foco movido a la siguiente tarjeta al archivar; y cero violaciones de axe en el smoke. |
| NFR-004-09 | La lista DEBERÁ verse completa en 360 px de ancho sin desplazamiento horizontal, con texto base de 16 px, en modo claro únicamente; las transiciones DEBERÁN durar de 150 a 300 ms, animar solo `opacity` o `transform` y desactivarse con `prefers-reduced-motion`. |
| NFR-004-10 | El BFF DEBERÁ propagar `X-Request-Id` al back y DEBERÁ registrar los errores sin cursor, cliente ni descripción. |
| NFR-004-11 | La interfaz DEBERÁ seguir funcionando contra el back 0.2.1 hasta que el back 0.3.0 esté desplegado: el PR de esta spec se integra solo después del despliegue en verde del back. |
| NFR-004-12 | La página `/cotizaciones` DEBERÁ ser un Server Component que obtenga la primera página en el servidor con el cliente del BFF (`server-only`, sin caché) y DEBERÁ delegar en un Client Component solo "Cargar más" y archivar; ningún dato se DEBERÁ pedir con `useEffect` al montar. |
| NFR-004-14 | La interfaz completa (todas las páginas, componentes, estados y `sesion-cerrada`) DEBERÁ usar solo los tokens de la sección 5.3; ningún archivo fuera de `globals.css` DEBERÁ contener colores hexadecimales ni clases de la paleta genérica de Tailwind (`blue-*`, `slate-*`, `gray-*`, `orange-*`, `sky-*`, `indigo-*`, etc.). |
| NFR-004-15 | El encabezado DEBERÁ mostrar el isotipo con `next/image` (con `alt`, `width` y `height` para no mover el contenido) y el nombre "Corte Limpio" en marino. |
| NFR-004-16 | Los componentes DEBERÁN declarar sus props como `Readonly<Props>`, las páginas DEBERÁN usar `await searchParams` y los route handlers nuevos DEBERÁN responder `Cache-Control: private, no-store`. |
| NFR-004-13 | La ruta DEBERÁ tener `loading.tsx` con un esqueleto que reserve el alto de las tarjetas (sin saltos de contenido), `error.tsx` con mensaje genérico y `reset`, y `metadata` con título "Mis cotizaciones". Cambiar de vista NO DEBERÁ desplazar la página al inicio (`scroll={false}`). |

## 5.1 Requisitos heredados

Se heredan todos los NFR transversales de `specs/requirements.md`. Esta spec especializa NFR-T-06 (tokens fuera del navegador), NFR-T-07 (CSP con nonce), NFR-T-08 (contenido como texto) y NFR-T-11 (`no-store` en datos del usuario).

## 5.2 Lecciones aplicadas de fallas anteriores

| Falla anterior | Control obligatorio en esta spec |
|----------------|----------------------------------|
| Las páginas se prerenderizaron sin nonce y la CSP bloqueó todo el JavaScript en producción; las pruebas unitarias estaban en verde. | NFR-004-05 y T-011: smoke que verifica el nonce en cada script de `/cotizaciones` y cero violaciones de CSP. No se agrega `generateStaticParams`, `export const dynamic = "force-static"` ni caché de página. |
| Un prefetch de una ruta privada sin sesión redirigió a `/api/auth/login`, rotó el PKCE y rompió el inicio de sesión. | NFR-004-06; el matcher del middleware conserva sus condiciones `missing`; prueba de que el encabezado no usa `Link` hacia `/api/auth/*`. |
| `returnTo` con caracteres de control permitía un redireccionamiento abierto. | FR-004-11 reutiliza el sanitizador existente; prueba con `/cotizaciones?vista=archivadas` válido y con `//evil`, `\t/evil` y `https://evil` inválidos. |
| Datos del usuario en caché compartida. | NFR-004-03 y prueba que verifica `no-store` en ambos route handlers. |
| El front se desplegó apuntando a capacidades que el back aún no tenía. | NFR-004-11: orden fijo, primero el back. |
| La interfaz mostraba texto libre donde el usuario esperaba opciones (combos de catálogo). | La lista usa pestañas y acciones fijas; no hay campos de texto libre nuevos. |
| La mutación completa en Windows tardaba horas. | En local, StrykerJS solo sobre los archivos cambiados; el gate completo en CI. |
| Un paso de CI falló por una caída externa. | Se relanza el job; nunca se cambian scripts, flujos ni umbrales. |

## 5.3 Paleta de marca (obligatoria en todo el front)

Colores tomados del logo (`public/logo-corte-limpio.png`): marino `#111e2f` y azul `#0154d6`. Los demás tonos se derivan de esos dos y cumplen contraste AA medido.

| Token (`@theme` en `globals.css`) | Valor | Uso | Contraste |
|-----------------------------------|-------|-----|-----------|
| `--color-marca-marino` | `#111e2f` | Texto principal, encabezado, títulos | 16.8:1 sobre blanco |
| `--color-marca-azul` | `#0154d6` | Botón primario, enlaces, foco, pestaña activa | 6.5:1 sobre blanco |
| `--color-marca-azul-oscuro` | `#0644a4` | Hover y activo del primario | 8.9:1 con texto blanco |
| `--color-marca-azul-suave` | `#ebf1fc` | Fondos de selección e información | 5.7:1 con texto azul |
| `--color-fondo` | `#f8f8f9` | Fondo de página | — |
| `--color-superficie` | `#ffffff` | Tarjetas, formularios, encabezado | — |
| `--color-borde` | `#dbdde0` | Bordes y divisores (no transmiten información) | — |
| `--color-texto` | `#111e2f` | Igual a marino | 15.8:1 sobre fondo |
| `--color-texto-secundario` | `#646d78` | Texto de apoyo | 4.95:1 sobre fondo |
| `--color-exito`, `--color-alerta`, `--color-peligro` | Se conservan los actuales | Solo para estados (completa, pendiente, error), siempre con texto | AA |

Se elimina `--color-acento` (naranja), que no está en el logo.

## 6. Criterios de aceptación

| ID | Requisitos | Dado / Cuando / Entonces |
|----|------------|--------------------------|
| CA-004-01 | FR-004-01, FR-004-02 | Dado un usuario con 3 cotizaciones, cuando abre `/cotizaciones`, entonces ve 3 tarjetas en el orden del API con cliente, total en MXN, fecha y aviso de pendientes cuando aplica. |
| CA-004-02 | FR-004-04 | Dadas 45 cotizaciones, cuando activa "Cargar más" dos veces, entonces ve 45 tarjetas sin duplicados y el botón desaparece. |
| CA-004-03 | FR-004-05 | Cuando cambia a "Archivadas", entonces la URL tiene `?vista=archivadas`, la solicitud lleva `archivadas=true` y recargar la página conserva la pestaña. |
| CA-004-04 | FR-004-06 | Dado un usuario nuevo, cuando abre `/cotizaciones`, entonces ve el estado vacío con "Crear mi primera cotización", que lleva a `/cotizar`. |
| CA-004-05 | FR-004-07, NFR-004-08 | Cuando archiva una tarjeta, entonces sale de "Activas" sin diálogo, el lector de pantalla anuncia "Cotización archivada", el foco pasa a la siguiente tarjeta y "Deshacer" la regresa a su lugar. |
| CA-004-06 | FR-004-08, FR-004-09 | Dada una cotización archivada, cuando la abre, entonces ve el aviso, no puede editar partidas y "Restaurar" la vuelve editable. |
| CA-004-07 | FR-004-10, NFR-004-06 | En `/cotizaciones` y `/cotizar`, el encabezado muestra la navegación con `aria-current` correcto y "Cerrar sesión" es un `<a>`. |
| CA-004-08 | FR-004-11 | Cuando abre `/` con sesión, entonces llega a `/cotizaciones`; al iniciar sesión sin `returnTo`, también. |
| CA-004-09 | FR-004-13 | Dado que el back responde 500 al pedir la segunda página, cuando activa "Cargar más", entonces conserva las 20 tarjetas, ve el error con `solicitudId` y "Reintentar" funciona. |
| CA-004-10 | NFR-004-01, NFR-004-02 | Cuando se llama al BFF con un parámetro desconocido, un `limite` fuera de rango, un `id` que no es ULID, un `Origin` ajeno o un cuerpo inválido, entonces responde 400 o 403 sin llamar al back (verificado con MSW sin manejador). |
| CA-004-11 | NFR-004-03 | Ambos route handlers responden `Cache-Control: no-store`. |
| CA-004-12 | NFR-004-05 | En producción, cada `<script>` de `/cotizaciones` lleva el nonce de la CSP y la consola no registra violaciones. |
| CA-004-13 | NFR-004-08, NFR-004-09 | El smoke con axe en `/cotizaciones` no registra violaciones y la página no se desborda a 360 px. |
| CA-004-14 | NFR-004-07 | Dada una sesión con el access token vencido y refresh inválido, cuando abre `/cotizaciones`, entonces llega a `/sesion-cerrada`. |
| CA-004-16 | NFR-004-12, NFR-004-13 | Cuando se abre `/cotizaciones`, entonces el HTML inicial ya trae las tarjetas de la primera página (sin solicitud del navegador a `/api/cotizaciones`), mientras carga se ve el esqueleto sin saltos, y un error del servidor muestra `error.tsx` con "Reintentar". |
| CA-004-17 | NFR-004-14 | Cuando corre la prueba de paleta sobre `src/`, entonces no encuentra hexadecimales fuera de `globals.css` ni clases de la paleta genérica; y en producción `/cotizar`, `/cotizaciones`, una cotización y `/sesion-cerrada` usan marino y azul de marca. |
| CA-004-18 | NFR-004-15 | El encabezado muestra el isotipo sin desplazamiento de contenido (CLS 0 en el smoke). |
| CA-004-15 | NFR-004-04 | Dado un cliente llamado `<img src=x onerror=alert(1)>`, cuando aparece en la lista, entonces se ve como texto literal. |

## 7. Preguntas abiertas

- ¿La pestaña por defecto debe recordar la última elección del usuario? Por ahora no (la URL manda).
