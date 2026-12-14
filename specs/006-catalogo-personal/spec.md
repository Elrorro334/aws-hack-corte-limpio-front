# Spec 006: Catálogo personal de precios, materiales y líneas (interfaz)

- **ID:** 006-catalogo-personal
- **Estado:** Separación del catálogo por cuenta validada manualmente en producción el 2026-12-14; E2E completo (T-012) pendiente. El PR #26 añadió acabados a líneas existentes y renombrado de líneas y acabados propios.
- **Fecha:** 2026-12-13
- **Depende de:** spec 005 del front desplegada y spec 006 del back desplegada (contrato con `catalogo/personal`, `catalogo/materiales` y `catalogo/ajustes-masivos`).
- **Repos afectados:** front (consumidor) · back (dueño del contrato y de los requisitos del API, spec 006)

## 1. Contexto

El back permite que cada usuario personalice su catálogo. Esta spec agrega la página **"Mi catálogo"** (`/catalogo`), donde el aluminero:

- ve sus precios por categoría;
- cambia precios con edición en línea;
- activa o desactiva materiales;
- crea vidrios y **líneas de aluminio** con sus acabados;
- restablece precios base;
- aplica un **ajuste masivo** por porcentaje.

El front nunca calcula precios: muestra lo que devuelve el API.

## 2. Alcance

### Dentro

- Página `/catalogo` (privada) con pestañas **Vidrios**, **Líneas de aluminio** y **Mano de obra**, y enlace "Mi catálogo" en el encabezado.
- Tabla por pestaña. Líneas de aluminio agrupa los perfiles por `linea` (propios) o por el prefijo de la clave (base) y muestra un renglón por acabado.
- Edición en línea del precio, interruptor Activo/Inactivo e insignia de origen (Base, Ajustado, Propio).
- Acciones:
  - "Restablecer precio base" en los ajustados.
  - "Eliminar" en los propios.
  - "Nuevo vidrio".
  - "Nueva línea", con varios acabados en un solo formulario.
  - "Agregar acabado" a una línea propia existente.
- Diálogo "Ajuste masivo" por categoría, con confirmación.
- Botón **"Actualizar precios"** en la vista de una cotización, que reenvía sus partidas al `PUT` existente para recalcular con el catálogo vigente.
- BFF para las rutas nuevas, copia del contrato y tipos regenerados.

### Fuera

- Importar o exportar catálogos (CSV/Excel).
- Historial de precios.
- Crear tipos de pieza o mano de obra nueva.
- Modo oscuro.

## 3. Actores y glosario

| Término | Significado |
|---------|-------------|
| Insignia de origen | "Base" (gris), "Ajustado" (azul de marca, con el precio base tachado al lado) y "Propio" (verde de éxito). |
| Línea | Grupo visual de perfiles de una misma línea de aluminio; cada acabado es un renglón con su precio por metro lineal. |
| Edición en línea | El precio se vuelve un campo al tocarlo; se guarda con Enter o al salir del campo, y se cancela con Escape. |

## 4. Requisitos funcionales (EARS)

| ID | Requisito |
|----|-----------|
| FR-006-01 | Cuando el usuario abra `/catalogo`, la interfaz DEBERÁ renderizar en el servidor `GET /api/catalogo/personal` y mostrar la pestaña Vidrios con columnas Nombre, Precio (MXN/m²), Origen y Activo. |
| FR-006-02 | En Líneas de aluminio, la interfaz DEBERÁ agrupar por línea, mostrar el nombre de la línea como encabezado y un renglón por acabado con Precio (MXN/ml), Origen y Activo. En Mano de obra, un renglón por tipo de pieza con Precio (MXN/pieza). |
| FR-006-03 | Cuando el usuario edite un precio y confirme, la interfaz DEBERÁ enviar `PUT /api/catalogo/materiales/{categoria}/{clave}` con `precioUnitario`, mostrar un indicador en el renglón mientras guarda y, al terminar, pintar el precio y el origen que devuelve el API. |
| FR-006-04 | Si el precio escrito no es un número entre 0.01 y 999999.99 con hasta 2 decimales, entonces la interfaz DEBERÁ mostrar el error junto al campo y no DEBERÁ llamar al BFF. La interfaz DEBERÁ aceptar coma o punto decimal y quitar `$` y separadores de miles antes de validar. |
| FR-006-05 | Cuando el usuario cambie el interruptor Activo, la interfaz DEBERÁ enviar `PUT` con `activo` y, si desactiva, DEBERÁ avisar con texto fijo bajo la tabla: "Los materiales inactivos no se usan en cotizaciones nuevas; las partidas que los usen quedarán sin precio." |
| FR-006-06 | Cuando el usuario elija "Restablecer precio base" en un material ajustado y confirme, la interfaz DEBERÁ enviar `DELETE` y mostrar el precio base devuelto en la nueva lectura. |
| FR-006-07 | Cuando el usuario elija "Eliminar" en un material propio y confirme con el nombre visible en el diálogo, la interfaz DEBERÁ enviar `DELETE` y quitar el renglón. |
| FR-006-08 | Cuando el usuario cree un vidrio con Nombre y Precio por m², la interfaz DEBERÁ enviar `POST /api/catalogo/materiales` con `categoria: "vidrio"` y agregar el renglón devuelto. |
| FR-006-09 | Cuando el usuario cree una línea con Nombre de línea y de 1 a 10 acabados (Acabado + Precio por ml), la interfaz DEBERÁ enviar un `POST` por acabado en secuencia y DEBERÁ mostrar el resultado por acabado (creado o error con su mensaje), conservando en el formulario solo los que fallaron para reintentarlos. |
| FR-006-10 | Si el API responde 409 `MATERIAL_DUPLICADO`, entonces la interfaz DEBERÁ mostrar "Ya existe un material con ese nombre en tu catálogo" junto al campo. Si responde 409 `LIMITE_MATERIALES`, DEBERÁ mostrar "Llegaste al máximo de 200 materiales propios". |
| FR-006-11 | Cuando el usuario abra "Ajuste masivo", elija categoría y porcentaje (−50 a +100, distinto de 0), la interfaz DEBERÁ mostrar la confirmación "Se aplicará {+8 %} a {N} materiales activos de {Perfiles}", con N contado de la lista ya cargada, y al confirmar DEBERÁ enviar `POST /api/catalogo/ajustes-masivos` con un `Idempotency-Key` generado al abrir el diálogo. |
| FR-006-12 | Cuando el ajuste masivo termine, la interfaz DEBERÁ volver a leer `GET /api/catalogo/personal`, mostrar "Se actualizaron {actualizados} materiales" y no DEBERÁ calcular precios por su cuenta en ningún momento. |
| FR-006-13 | Cuando el usuario toque "Actualizar precios" en una cotización no archivada y confirme ("Se recalculará con los precios actuales de tu catálogo"), la interfaz DEBERÁ reenviar sus partidas actuales con el `PUT` de partidas existente y pintar los importes y totales devueltos. |
| FR-006-14 | Mientras el usuario no tenga materiales propios ni ajustes, la interfaz DEBERÁ mostrar arriba el aviso "Estás usando el catálogo base de Corte Limpio. Ajusta los precios a los de tu taller." |
| FR-006-15 | La interfaz DEBERÁ mostrar el contador "{propios} de 200 materiales propios" junto a los botones de creación y DEBERÁ deshabilitarlos al llegar a 200. |

## 5. Requisitos no funcionales (EARS)

| ID | Requisito |
|----|-----------|
| NFR-006-01 | El navegador DEBERÁ hablar solo con el BFF. El BFF DEBERÁ validar `Origin`, tamaño (≤ 2 KB) y cuerpo con `zod` `.strict()` con las mismas reglas del contrato, y `{categoria}`/`{clave}` con el enumerado y `^[a-z0-9_]{1,80}$`, antes de llamar al back. |
| NFR-006-02 | El BFF DEBERÁ responder todas las rutas de catálogo con `Cache-Control: private, no-store` y sin cachés de Next.js. `GET /api/catalogo` pasa a ser también `private, no-store`, porque ahora depende del usuario. |
| NFR-006-03 | La interfaz DEBERÁ mostrar los precios con `formatearMxn` y no DEBERÁ hacer aritmética con ellos (multiplicar, sumar o redondear); la única conversión permitida es convertir el texto escrito por el usuario a número para enviarlo. |
| NFR-006-04 | La tabla DEBERÁ ser navegable con teclado: cada precio es un botón con `aria-label` "Editar precio de {nombre}", el interruptor es un `role="switch"` con `aria-checked`, y los resultados de guardado se anuncian en una región `aria-live="polite"`. |
| NFR-006-05 | En pantallas menores a 640 px, cada renglón DEBERÁ mostrarse como tarjeta con objetivos táctiles de al menos 44 × 44 px y sin desplazamiento horizontal. |
| NFR-006-06 | La interfaz DEBERÁ aplicar actualización optimista solo al interruptor Activo y DEBERÁ revertirla si el API falla, con el mensaje del error. Los precios se pintan solo con la respuesta del API. |
| NFR-006-07 | `/catalogo` DEBERÁ ser ruta privada en `esRutaPrivada` y DEBERÁ mantener el render dinámico con nonce. |
| NFR-006-08 | El front de esta spec DEBERÁ seguir funcionando contra el contrato vigente: si el back aún no tiene las rutas (404 del BFF), la página DEBERÁ mostrar "Esta función estará disponible pronto" en lugar de fallar. |

## 5.1 Requisitos heredados

Se heredan todos los NFR transversales de `specs/requirements.md` del front y los de las specs 004 y 005 (paleta de marca, nonce, BFF con `Origin`, renovación ante 401).

## 6. Criterios de aceptación

| ID | Requisitos | Dado / Cuando / Entonces |
|----|------------|--------------------------|
| CA-006-01 | FR-006-01, 02, 14 | Dado un usuario nuevo, `/catalogo` muestra el catálogo base en las tres pestañas y el aviso de catálogo base. |
| CA-006-02 | FR-006-03, 04 | Escribir "$1,250.5" guarda 1250.50; escribir "0", "abc" o "10.001" muestra el error sin llamar al BFF (MSW sin solicitudes). |
| CA-006-03 | FR-006-05, NFR-006-06 | Desactivar con el API fallando revierte el interruptor y muestra el error. |
| CA-006-04 | FR-006-09, 10 | Crear la línea "Eurovent 35" con acabados natural y negro, con el segundo en 409, deja creado el primero y en el formulario solo el segundo con su error. |
| CA-006-05 | FR-006-11, 12 | El ajuste masivo de +8 % en Perfiles muestra "a 5 materiales activos", envía `Idempotency-Key` y, al terminar, pinta los precios de la nueva lectura. |
| CA-006-06 | FR-006-13 | "Actualizar precios" en una cotización envía las mismas partidas y muestra los totales nuevos del API. |
| CA-006-07 | NFR-006-01 | El BFF responde 400 sin llamar al back ante campo desconocido, categoría inválida, clave con mayúsculas o cuerpo de 2 KB + 1; 403 ante `Origin` ajeno. |
| CA-006-08 | NFR-006-02 | Todas las respuestas del BFF de catálogo llevan `private, no-store`. |
| CA-006-09 | NFR-006-04, 05 | axe sin violaciones en `/catalogo`; a 375 px no hay desplazamiento horizontal (Playwright). |
| CA-006-10 | NFR-006-03 | La prueba de mutación de los componentes de catálogo no encuentra operaciones aritméticas sobre precios (revisión de código y prueba de que el precio pintado es el del API). |
| CA-006-11 | NFR-006-08 | Con el BFF devolviendo 404, la página muestra el aviso "disponible pronto". |

## 7. Preguntas abiertas

- ¿Mostrar en cada cotización si fue calculada con precios anteriores al último cambio del catálogo? Requiere que el back guarde la fecha del catálogo usado; queda para una spec futura.
