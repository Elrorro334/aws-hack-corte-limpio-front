# Plan 006: Catálogo personal de precios, materiales y líneas (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Implementado y desplegado; E2E T-012 pendiente. El PR #26 añadió edición de líneas y acabados propios.

## 1. Resumen técnico

- Módulo nuevo `src/modules/catalogo/` (P11: cada funcionalidad nueva es un módulo).
- `/catalogo` es un Server Component que lee la vista personal con un módulo `server-only` y entrega los datos a componentes cliente pequeños por pestaña.
- Las escrituras van por el BFF a las rutas nuevas del back.
- El botón "Actualizar precios" vive en el módulo de cotizaciones y reutiliza `useActualizarPartidas`.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas | `app/catalogo/page.tsx` (`await connection()`, `obtenerCatalogoPersonal()`), `loading.tsx` (esqueleto de tabla), `error.tsx`. | FR-006-01, NFR-006-07, 08 |
| Domain (`modules/catalogo/domain`) | `MaterialPersonal`, `OrigenMaterial`, `agruparPorLinea(materiales)` (usa `linea` si existe; si no, separa la clave base por el último `_` conocido como acabado según la lista de acabados del propio catálogo), `interpretarPrecio(texto) → Result<number>` (quita `$`, espacios y comas de miles; acepta coma decimal si no hay punto; máximo 2 decimales; rango), `validarPorcentaje`. | FR-006-02, 04, 11 |
| Application | Puerto `CatalogoGateway` (`obtenerPersonal`, `crear`, `actualizar`, `borrar`, `ajusteMasivo`). Casos de uso con `Result<T>`, incluido `crearLinea(nombre, acabados[])` en secuencia con resultado por acabado. | FR-006-03, 05 a 12 |
| Infrastructure | `HttpCatalogoGateway` hacia `/api/catalogo/*`; mapeadores desde `components["schemas"]`. | NFR-006-01 |
| UI (`modules/catalogo/ui`) | `PaginaCatalogo` (pestañas con `role="tablist"`), `TablaVidrios`, `TablaLineas`, `TablaManoObra`, `CeldaPrecioEditable`, `InterruptorActivo`, `InsigniaOrigen`, `DialogoNuevoVidrio`, `DialogoNuevaLinea`, `DialogoAjusteMasivo`, `DialogoConfirmacion`, `AvisoCatalogoBase`, `ContadorPropios`. Hooks `useCatalogoPersonal`, `useGuardarMaterial`. | FR-006-01 a 15, NFR-006-04 a 06 |
| Cotizaciones (existente) | `BotonActualizarPrecios` en `VistaCotizacion`, que reutiliza `useActualizarPartidas`. | FR-006-13 |
| BFF | `api/catalogo/personal/route.ts` (GET), `api/catalogo/materiales/route.ts` (POST), `api/catalogo/materiales/[categoria]/[clave]/route.ts` (PUT, DELETE), `api/catalogo/ajustes-masivos/route.ts` (POST, exige `Idempotency-Key`). `clienteBackend.metodo` admite `DELETE`. Esquemas `zod` `.strict()` en `server/catalogo/esquemas.ts`. `api/catalogo/route.ts` pasa a `private, no-store`. | NFR-006-01, 02 |
| Navegación | `Encabezado`: enlace "Mi catálogo" (ícono `lucide-react` `Tags`). `esRutaPrivada` incluye `/catalogo`. | NFR-006-07 |

## 3. Modelo de datos

Sin almacenamiento en el front. Estado en hooks: lista de materiales, renglón en edición, resultados por acabado del formulario de línea e `Idempotency-Key` del diálogo de ajuste masivo (se genera al abrir el diálogo con `crypto.randomUUID()` y se descarta al cerrarlo).

## 4. Contrato

Copia exacta del contrato del back con la spec 006 (versión menor que corresponda; prevista 0.6.0), regenerando `tipos.ts`. Endpoints: `obtenerCatalogoPersonal`, `crearMaterial`, `actualizarMaterial`, `borrarMaterial` y `aplicarAjusteMasivo`.

## 5. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ☑ | Sin variables nuevas. |
| P2 Todo en AWS | ☑ | Amplify existente. |
| P3 Serverless pago por uso | ☑ | Sin recursos nuevos. |
| P4 Región us-east-2 | ☑ | Sin cambios. |
| P5 IaC con CDK | ☑ | Sin infraestructura nueva. |
| P6 Spec antes que código | ☑ | Esta spec y la del back. |
| P7 La IA propone, el sistema calcula | ☑ | El front no calcula precios (NFR-006-03); el ajuste masivo lo calcula el back. |
| P8 Commits pequeños | ☑ | Una tarea por commit. |
| P9 Contrato primero | ☑ | T-001. |
| P10 Simplicidad | ☑ | Tres tablas y cuatro diálogos; sin importación. |
| P11 Clean Architecture | ☑ | Módulo `catalogo` con `eslint-plugin-boundaries`. |
| P12 Calidad ≥ 90 % | ☑ | Vitest + MSW, StrykerJS, Playwright y axe. |
| P13 Seguridad fintech / OWASP | ☑ | Matriz 5.1. |
| P14 Escalable y caché en servidor | ☑ | Datos del usuario sin caché. |
| P15 Ramas; solo `main` despliega | ☑ | `feature/006-catalogo-personal`, después del back. |

## 5.1 Matriz OWASP Top 10:2025

| Riesgo | Control en esta spec |
|--------|----------------------|
| A01 Broken Access Control | Identidad solo desde la cookie en el BFF; el back aísla por usuario. |
| A02 Security Misconfiguration | `private, no-store`; render dinámico con nonce. |
| A03 Software Supply Chain Failures | Sin dependencias nuevas. |
| A04 Cryptographic Failures | Cookies de sesión existentes; TLS. |
| A05 Injection | `zod` `.strict()`; React escapa los nombres; sin `dangerouslySetInnerHTML`. |
| A06 Insecure Design | Confirmación en ajuste masivo y borrado; idempotencia del ajuste. |
| A07 Authentication Failures | Ruta privada; renovación ante 401. |
| A08 Software or Data Integrity Failures | Se pinta solo lo que devuelve el API. |
| A09 Security Logging and Alerting Failures | El BFF no registra cuerpos ni nombres de materiales. |
| A10 Mishandling of Exceptional Conditions | Errores por renglón y por acabado; reversión del optimista. |
