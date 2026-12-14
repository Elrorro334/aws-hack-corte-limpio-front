# Plan 004: Mis cotizaciones (interfaz del gestor e historial por usuario)

- **Spec:** [spec.md](spec.md)
- **Estado:** Implementado y desplegado; E2E T-013 pendiente.

## 1. Resumen técnico

Se extiende el módulo `cotizaciones` con una página de lista, un encabezado de navegación compartido y la acción de archivar y restaurar. El navegador habla solo con dos route handlers nuevos del BFF, que validan con `zod` estricto, verifican `Origin` en la mutación, agregan el Bearer desde la cookie `__Host-` y responden `no-store`. Las páginas siguen dinámicas con nonce (D15 de `memory.md`). El inicio pasa de `/cotizar` a `/cotizaciones`.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas (`src/app/`) | `cotizaciones/page.tsx` como Server Component: lee `searchParams.vista`, pide la primera página con `obtenerListaInicial` (BFF, `server-only`) y se la pasa a `ListaCotizaciones` (Client Component); `cotizaciones/loading.tsx` (esqueleto con el alto de 3 tarjetas), `cotizaciones/error.tsx` (`'use client'`, `reset`), `metadata` con título; `page.tsx` redirige a `/cotizaciones`; `(privado)/layout.tsx` o el layout raíz monta `EncabezadoApp`. Sin `force-static`, `generateStaticParams` ni `revalidate`. | FR-004-01, 05, 10, 11, NFR-004-05 |
| Domain | `ResumenCotizacion`; `formatearFechaRelativa(fecha, ahora)` y `formatearFechaAbsoluta` en `America/Mexico_City` con `Intl`; `textoPendientes(n)`. | FR-004-02 |
| Application | Puerto `CotizacionesGateway.listar({ archivadas, cursor })` y `cambiarArchivo(id, archivada)`; casos de uso `listarCotizaciones` y `cambiarArchivo` con `Result<T>`. | FR-004-01, 04, 07, 08 |
| Infrastructure | `HttpCotizacionesGateway`: `GET /api/cotizaciones?limite=20&archivadas=..&cursor=..` y `PUT /api/cotizaciones/{id}/archivo` con `AbortController` de 20 s y traducción del esquema `Error`; mapeador `ResumenCotizacion`. | NFR-004-01 |
| UI | `ListaCotizaciones` (`'use client'`, recibe la página inicial por props), `TarjetaCotizacion` (enlace `Link` de toda la tarjeta y botón de archivar separado, sin anidar interactivos), `VistasCotizacion` (`nav` con dos `Link` `scroll={false}` y `aria-current`), `AvisoDeshacer` (`aria-live="polite"`, 8 s), `EstadoVacio`, `EncabezadoApp`; íconos SVG del set ya usado en el proyecto; hooks `useListaCotizaciones` (parte de la página inicial, acumula y deduplica por `id`) y `useCambiarArchivo`. `VistaCotizacion` muestra `AvisoArchivada` y pasa `soloLectura` a `TablaPartidas`. | FR-004-01 a 13, NFR-004-04, 08, 09 |
| BFF (`src/app/api`, `src/server`) | `server/cotizaciones/obtenerListaInicial.ts` (`import "server-only"`, lee la sesión de las cookies, llama al back con `cache: "no-store"`, renueva una vez ante 401 y si falla redirige a `/sesion-cerrada`). `api/cotizaciones/route.ts` (`GET`, para "Cargar más"): esquema `zod` `.strict()` de `limite` (1–50), `cursor` (`^[A-Za-z0-9_-]{1,128}$`), `archivadas` (`"true"|"false"`). `api/cotizaciones/[id]/archivo/route.ts` (`PUT`): `validarOrigen`, `id` ULID, cuerpo ≤ 1 KB y `{ archivada: boolean }` estricto. Ambos usan `clienteBackend` (Bearer, `X-Request-Id`, una renovación ante 401) y responden `no-store`. | NFR-004-01 a 03, 07, 10 |
| Auth | `sanitizarReturnTo` cambia su destino por defecto a `/cotizaciones`; el callback también. | FR-004-11 |
| Shared | `shared/infrastructure/api/tipos.ts` regenerado del contrato 0.3.0. | P9 |
| Estilos | `globals.css` con los tokens de la spec 5.3 (y `body` con `--color-fondo`/`--color-texto`); migración de **todas** las clases de color existentes a tokens (`bg-marca-azul`, `text-texto-secundario`, `border-borde`, `ring-marca-azul`…); prueba `paleta.test.ts` que recorre `src/` y falla ante hexadecimales fuera de `globals.css` o clases `(bg|text|border|ring|from|to|fill|stroke|outline|divide|placeholder)-(blue|slate|gray|zinc|neutral|orange|sky|indigo|…)-NNN`. | NFR-004-14, 15 |

## 3. Modelo de datos

Sin almacenamiento en el front. Estado en memoria del cliente:

| Estado | Contenido |
|--------|-----------|
| `useListaCotizaciones` | `tarjetas: ResumenCotizacion[]`, `siguienteCursor?: string`, `cargando`, `error?`. Al cambiar de vista se reinicia. |
| URL | `?vista=activas|archivadas` (por defecto activas). El cursor nunca va en la URL. |

## 4. Contrato

Copia exacta de `specs/001-cotizacion-copiloto/contracts/openapi.yaml` 0.3.0 del back (dueño), salvo la línea de descripción que indica que es copia. Endpoints consumidos: `listarCotizaciones`, `cambiarArchivo` y los existentes. `archivada` y `archivadaEn` se leen como opcionales (`archivada ?? false`).

## 5. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ☑ | Sin variables nuevas. |
| P2 Todo en AWS | ☑ | Amplify Hosting existente. |
| P3 Serverless pago por uso | ☑ | Sin recursos nuevos. |
| P4 Región us-east-2 | ☑ | Sin cambios. |
| P5 IaC con CDK | ☑ | Sin cambios de infraestructura. |
| P6 Spec antes que código | ☑ | Esta spec y la del back. |
| P7 La IA propone, el sistema calcula | ☑ | El front muestra `total` y pendientes del back; no calcula montos. |
| P8 Commits pequeños | ☑ | Una tarea por commit. |
| P9 Contrato primero | ☑ | T-001 copia el contrato 0.3.0 y regenera tipos antes del código. |
| P10 Simplicidad | ☑ | "Cargar más" en vez de paginación numerada; sin búsqueda. |
| P11 Clean Architecture | ☑ | Capas del módulo; `eslint-plugin-boundaries`. |
| P12 Calidad ≥ 90 % | ☑ | Vitest + MSW, StrykerJS en CI, Playwright smoke. |
| P13 Seguridad fintech / OWASP | ☑ | Matriz 5.1. |
| P14 Escalable y caché en servidor | ☑ | Sin estado en servidor; datos del usuario sin caché. |
| P15 Ramas; solo `main` despliega | ☑ | `feature/004-mis-cotizaciones`; integración después del back. |

## 5.1 Matriz OWASP Top 10:2025

| Riesgo | Control en esta spec |
|--------|----------------------|
| A01 Broken Access Control | La identidad la pone el BFF con el token de la cookie; el front nunca envía ni muestra IDs de usuario; el back aplica propiedad (404 en ajenos). Middleware protege `/cotizaciones`. |
| A02 Security Misconfiguration | CSP con nonce y render dinámico; `no-store`; encabezados existentes. |
| A03 Software Supply Chain Failures | Sin dependencias nuevas; lockfile, auditoría y SBOM en CI. |
| A04 Cryptographic Failures | Tokens solo en cookies `__Host-` cifradas, `HttpOnly`, `Secure`, `SameSite`. |
| A05 Injection | Cliente y descripción como texto (NFR-004-04, CA-004-15); parámetros validados con `zod` estricto; `id` ULID antes de armar la ruta al back. |
| A06 Insecure Design | Archivar reversible con "Deshacer" (sin diálogo, porque no destruye nada); sin borrado físico. |
| A07 Authentication Failures | Una sola renovación ante 401 y salida a `/sesion-cerrada`; enlaces de auth como `<a>`. |
| A08 Software or Data Integrity Failures | Contrato copiado del back y tipos generados; validación `Origin` en la mutación. |
| A09 Security Logging and Alerting Failures | `X-Request-Id` propagado; logs sin cursor ni datos del cliente. |
| A10 Mishandling of Exceptional Conditions | Errores con mensaje genérico, `solicitudId` y reintento sin perder estado. |

## 6. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Volver a prerenderizar una página y perder el nonce. | Alto | Prueba de que el layout llama a `connection()` y smoke de nonce en `/cotizaciones` (T-011). |
| Integrar el front antes que el back 0.3.0. | Alto | NFR-004-11; el PR se integra solo tras el despliegue en verde del back. |
| Tarjetas duplicadas al cargar más tras archivar. | Medio | Deduplicación por `id` en `useListaCotizaciones` con prueba. |
| El Server Component de la lista se vuelve estático o se cachea al pedir datos en el servidor. | Alto | `fetch` con `cache: "no-store"`, lectura de cookies (fuerza render dinámico) y el `connection()` del layout; prueba de que `obtenerListaInicial` usa `no-store`. |
| Interactivos anidados (botón dentro de enlace) rompen teclado y lectores. | Medio | Tarjeta con enlace y botón hermanos; prueba con Testing Library por rol. |
| El cambio de inicio a `/cotizaciones` rompe el smoke actual de `/cotizar`. | Medio | Se actualizan los smokes existentes en la misma tarea (T-009). |
