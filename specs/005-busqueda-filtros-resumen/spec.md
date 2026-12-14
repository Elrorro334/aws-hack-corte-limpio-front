# Spec 005: Búsqueda, filtros y resumen de cotizaciones (interfaz)

- **ID:** 005-busqueda-filtros-resumen
- **Estado:** Búsqueda y resumen validados manualmente en producción el 2026-12-14; E2E completo con dos cuentas (T-012) pendiente.
- **Fecha:** 2026-12-13
- **Depende de:** spec 004 del front (página `/cotizaciones`, paleta de marca) y spec 005 del back desplegada.
- **Repos afectados:** front (consumidor) · back (dueño del contrato y de los requisitos del API, spec 005)

## 1. Contexto

La página "Mis cotizaciones" de la spec 004 lista el historial. Esta spec la convierte en un tablero de gestión, con tres piezas:

- Arriba, un resumen en tres tarjetas: "12 activas", "3 por completar" y "$45,000 cotizado en diciembre". Cada tarjeta lleva a su filtro.
- Debajo, una barra con buscador por cliente o texto, filtro de estado y filtro de fecha.
- La lista responde a esos filtros.

Los requisitos del API están en la spec 005 del backend.

## 2. Alcance

### Dentro

- Resumen con tres tarjetas en la parte superior de `/cotizaciones`, renderizado en el servidor junto con la primera página.
- Buscador por cliente o texto: envío con Enter o al dejar de escribir 400 ms, mínimo 2 caracteres, botón para limpiar.
- Filtro de estado: "Todas", "Completas", "Por completar".
- Filtro de fecha con atajos: "Este mes", "Mes pasado", "Últimos 90 días", "Rango…" (dos campos de fecha).
- Chips de filtros activos con "Quitar" y "Limpiar todo".
- "Seguir buscando" cuando el API indique `revisionCompleta: false`.
- Route handlers del BFF `POST /api/cotizaciones/busquedas` y `GET /api/cotizaciones/resumen`.
- Copia del contrato 0.4.0 y tipos regenerados.

### Fuera

- Guardar búsquedas, ordenar distinto, exportar y gráficas.
- Sugerencias o autocompletado de clientes.
- Modo oscuro.

## 3. Actores y glosario

| Término | Significado |
|---------|-------------|
| Resumen | Tres tarjetas con contadores que vienen del API; el front no calcula nada. |
| Barra de filtros | Buscador, estado y fecha. |
| Filtros en URL | `estado`, `desde`, `hasta` y `vista` viajan en la URL; el texto buscado **no** (puede traer nombres de clientes). |

## 4. Requisitos funcionales (EARS)

| ID | Requisito |
|----|-----------|
| FR-005-01 | Cuando el usuario abra `/cotizaciones`, la interfaz DEBERÁ mostrar arriba tres tarjetas: "N activas", "N por completar" y "$X cotizado en <mes>", con el mes en español a partir de `mes.periodo`, el total con `formatearMxn` y debajo "N cotizaciones este mes". |
| FR-005-02 | Si el resumen viene con `completo: false`, entonces la interfaz DEBERÁ mostrar los contadores con el prefijo "Más de" y una nota "Conteo parcial". |
| FR-005-03 | Cuando el usuario active la tarjeta "por completar", la interfaz DEBERÁ aplicar `estado=por_completar`. Cuando active la del mes, DEBERÁ aplicar el rango del mes en curso. |
| FR-005-04 | Cuando el usuario escriba al menos 2 caracteres en el buscador y presione Enter o deje de escribir 400 ms, la interfaz DEBERÁ buscar con `q` y los demás filtros activos. |
| FR-005-05 | Cuando el usuario elija un estado o un rango de fechas, la interfaz DEBERÁ actualizar la URL (`estado`, `desde`, `hasta`) sin desplazar la página y DEBERÁ volver a cargar la lista desde la primera página. |
| FR-005-06 | Mientras haya filtros activos, la interfaz DEBERÁ mostrar un chip por filtro con "Quitar" y un botón "Limpiar todo". |
| FR-005-07 | Si la búsqueda no tiene resultados, entonces la interfaz DEBERÁ mostrar "No encontramos cotizaciones con esos filtros" y "Limpiar filtros". |
| FR-005-08 | Si el API devuelve `revisionCompleta: false`, entonces la interfaz DEBERÁ mostrar "Seguir buscando", que continúa con el cursor y agrega resultados al final. |
| FR-005-09 | Cuando el usuario archive o restaure una cotización, la interfaz DEBERÁ volver a pedir el resumen para que los contadores coincidan. |
| FR-005-10 | Cuando se abra `/cotizaciones` con `estado`, `desde` o `hasta` en la URL, la interfaz DEBERÁ aplicarlos desde el render del servidor. |
| FR-005-11 | Si `desde` es posterior a `hasta`, el rango supera 366 días o `hasta` es futuro, entonces la interfaz DEBERÁ mostrar el error junto al campo y no DEBERÁ llamar al BFF. |

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-005-01 | El navegador DEBERÁ hablar solo con el BFF. El BFF DEBERÁ validar el cuerpo de la búsqueda con `zod` `.strict()` (mismas reglas que el contrato, máximo 2 KB) y `Origin` propio, y DEBERÁ responder 400 o 403 sin llamar al back si no cumple. |
| NFR-005-02 | La interfaz no DEBERÁ poner el texto buscado en la URL, en `localStorage`, en `sessionStorage` ni en logs. El BFF no DEBERÁ registrar el cuerpo de la búsqueda. |
| NFR-005-03 | El BFF DEBERÁ responder búsqueda y resumen con `Cache-Control: private, no-store` y sin cachés de Next.js. |
| NFR-005-04 | La página DEBERÁ obtener en el servidor, en paralelo (`Promise.all`), el resumen y la primera página filtrada según la URL, y DEBERÁ mantener el render dinámico con nonce (lecciones de la spec 004). |
| NFR-005-05 | La interfaz DEBERÁ cancelar con `AbortController` la búsqueda anterior al iniciar una nueva y DEBERÁ ignorar respuestas viejas, para que la lista nunca muestre resultados de otro filtro. |
| NFR-005-06 | La interfaz DEBERÁ cumplir WCAG 2.2 AA en esta pantalla: <br>• buscador con `label` visible o `aria-label`, `type="search"` y botón de limpiar con nombre accesible; <br>• estado como grupo de radios o botones con `aria-pressed`; <br>• campos de fecha con `label`; <br>• conteo de resultados anunciado con `aria-live="polite"`; <br>• tarjetas del resumen como botones con nombre completo ("3 cotizaciones por completar, ver"); <br>• objetivos de 44 px y foco visible. |
| NFR-005-07 | La pantalla DEBERÁ usar solo los tokens de la paleta de marca (spec 004 del front, sección 5.3) y pasar `paleta.test.ts`: tarjetas en `superficie` con borde `borde`, cifras en `marca-marino`, acción y filtro activo en `marca-azul` sobre `marca-azul-suave`, aviso de pendientes con `alerta` más texto. |
| NFR-005-08 | La barra de filtros DEBERÁ funcionar en 360 px: buscador a todo el ancho y filtros en un panel desplegable con su conteo ("Filtros (2)"), sin desplazamiento horizontal. |
| NFR-005-09 | El resumen DEBERÁ reservar su alto mientras carga (esqueleto en `loading.tsx`), para que la página no salte (CLS menor a 0.1). |
| NFR-005-10 | Los componentes DEBERÁN tener props `Readonly<Props>`; la página DEBERÁ usar `await searchParams`; los cálculos de fechas del atajo DEBERÁN hacerse en `America/Mexico_City` con `Intl` y probarse con fecha fija. |

## 5.1 Requisitos heredados

Se heredan los NFR transversales de `specs/requirements.md` y los de la spec 004 del front, en especial: CSP con nonce y render dinámico, `<a>` para `/api/auth/*`, contenido como texto, BFF con `zod` estricto y `Origin`, y paleta de marca.

## 5.2 Lecciones aplicadas de fallas anteriores

| Falla anterior | Control obligatorio en esta spec |
|----------------|----------------------------------|
| CSP sin nonce por páginas prerenderizadas. | Smoke de nonce y cero violaciones en `/cotizaciones` con filtros en la URL (T-010). |
| Texto libre donde el usuario esperaba opciones. | Estado y fechas son opciones fijas; solo el buscador es texto. |
| Datos del usuario en caché o en URLs. | NFR-005-02 y NFR-005-03 con pruebas. |
| Integrar el front antes que el back. | El PR se integra después del despliegue en verde del back 005. |
| Condiciones de carrera en la interfaz. | NFR-005-05 con prueba de respuestas desordenadas en MSW. |

## 6. Criterios de aceptación

| ID | Requisitos | Dado / Cuando / Entonces |
|----|------------|--------------------------|
| CA-005-01 | FR-005-01 | Dado un resumen `{activas:12, porCompletar:3, mes:{periodo:"2026-12", totalCotizado:45000, cotizaciones:4}}`, cuando abre `/cotizaciones`, entonces ve "12 activas", "3 por completar" y "$45,000.00 cotizado en diciembre". |
| CA-005-02 | FR-005-02 | Con `completo: false`, entonces ve "Más de 12 activas" y "Conteo parcial". |
| CA-005-03 | FR-005-03, FR-005-05 | Cuando activa "3 por completar", entonces la URL tiene `estado=por_completar`, la lista se filtra y el chip "Por completar" aparece. |
| CA-005-04 | FR-005-04, NFR-005-02 | Cuando escribe "martinez" y espera 400 ms, entonces se envía un `POST` con `q`, la URL no contiene "martinez" y aparecen solo coincidencias. |
| CA-005-05 | FR-005-06, FR-005-07 | Cuando no hay resultados, entonces ve el estado vacío de búsqueda y "Limpiar filtros" deja la lista sin filtros. |
| CA-005-06 | FR-005-08 | Con `revisionCompleta: false`, entonces "Seguir buscando" agrega resultados sin duplicados. |
| CA-005-07 | FR-005-09 | Cuando archiva una cotización por completar, entonces el contador baja en uno. |
| CA-005-08 | FR-005-10 | Cuando abre `/cotizaciones?estado=completas&desde=2026-12-01&hasta=2026-12-13`, entonces el HTML inicial ya trae la lista filtrada y los controles reflejan los filtros. |
| CA-005-09 | FR-005-11 | Con `desde` posterior a `hasta`, entonces ve el error junto al campo y no hay solicitud de red. |
| CA-005-10 | NFR-005-01 | Cuando se llama al BFF con un campo extra, `q` de 81 caracteres, 2 KB + 1 o `Origin` ajeno, entonces responde 400 o 403 sin llamar al back. |
| CA-005-11 | NFR-005-05 | Dadas dos búsquedas seguidas cuya primera respuesta llega después, entonces la lista muestra solo los resultados de la segunda. |
| CA-005-12 | NFR-005-06, NFR-005-08 | Axe sin violaciones y sin desbordamiento a 360 px, con el panel de filtros abierto y cerrado. |
| CA-005-13 | NFR-005-07 | `paleta.test.ts` en verde con los componentes nuevos. |
| CA-005-14 | NFR-005-09 | CLS menor a 0.1 en el smoke de `/cotizaciones`. |

## 7. Preguntas abiertas

- ¿El buscador debe recordar el último texto al volver de una cotización? Por ahora no, para no guardar nombres de clientes en el navegador.
