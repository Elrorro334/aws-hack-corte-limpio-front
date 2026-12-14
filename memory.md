# memory.md — Estado vivo del proyecto (frontend)

Última actualización: 2026-12-14

## Estado actual

- Fase: specs `001`, `004`, `005` y `006` integradas y desplegadas en producción en AWS Amplify Hosting (`us-east-2`, `https://main.d1de0zouhttl5x.amplifyapp.com`, último despliegue [run 49242745555](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49242745555)). Spec `007-compartir-cotizacion` implementada en `feature/007-compartir-cotizacion` (PR #21) e integrada con `main`, pendiente `T-001` (copia del contrato del back 007), `T-014` y `T-016` en producción.
- Código: aplicación Next.js 16 (App Router, TypeScript) con Tailwind CSS v4 en modo claro y Clean Architecture por módulo (`domain`, `application`, `infrastructure`, `ui`, `index.ts`), BFF en `src/server` (`auth` PKCE `openid email profile` con cookies `__Host-` cifradas de 7 días para refresh y lectura tras expirar el access token de 1 h, `api/clienteBackend.ts`, `api/respuestaBff.ts` con límite de 16 KB, `cache/catalogo.ts`, `seguridad/`), `middleware.ts` con CSP por nonce, `amplify.yml` para Next.js 16 SSR, IaC con AWS CDK en C# (`infra/CorteLimpio.Front.Infra`) y CI/CD en `.github/workflows/{ci,codeql,despliegue}.yml`.

## Entorno

| Elemento | Valor |
|----------|-------|
| Carpeta local base | `C:\Users\Rodrigo\Desktop\aws-hackaton` |
| Frontend local | `aws-hackaton-front` |
| Backend local | `aws-hackaton-back` |
| Repo frontend | https://github.com/Elrorro334/aws-hack-corte-limpio-front.git |
| Repo backend | https://github.com/Elrorro334/aws-hack-corte-limpio-back.git |
| Rama principal | `main` (única que despliega) |
| Rama de trabajo actual | `feature/007-compartir-cotizacion` |
| Región AWS | `us-east-2` (US East, Ohio) |
| Fecha de entrega | 2026-12-14 |
| URL del frontend (Amplify `main`) | `https://main.d1de0zouhttl5x.amplifyapp.com` (app `d1de0zouhttl5x`, stack `CorteLimpioFrontStack`) |
| URL del API | `https://x53zup7yw2.execute-api.us-east-2.amazonaws.com/api/` (`API_BASE_URL` en servidor) |

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS v4 en modo claro · Clean Architecture (`eslint-plugin-boundaries`) · BFF en `src/server` · Vitest + MSW + Testing Library + StrykerJS + Playwright · AWS Amplify Hosting.

## Decisiones

| ID | Decisión | Fuente |
|----|----------|--------|
| D1 | Región única `us-east-2`. | Constitución P4 |
| D2 | Next.js con App Router y TypeScript, Tailwind CSS solo en modo claro. | ADR-0001 |
| D3 | ~~La URL del API llega por `NEXT_PUBLIC_API_BASE_URL`~~. Reemplazada por D9. | ADR-0001 |
| D4 | Hosting en AWS Amplify Hosting conectado al repositorio, pago por uso. | ADR-0001 |
| D5 | El contrato OpenAPI es propiedad del backend; este repo guarda una copia sincronizada y genera sus tipos a partir de ella. | Constitución P9 |
| D6 | El cliente no calcula precios: muestra los importes del API. | Constitución P7 |
| D7 | Remote `origin` apunta al repo del frontend y la historia local parte del commit inicial remoto (`4e4f215`), sin reescribirlo. | Sesión 2026-12-12 |
| D8 | Clean Architecture por módulo (`domain`, `application`, `infrastructure`, `ui`) con rutas de Next.js como composición; regla verificada con `eslint-plugin-boundaries`. | ADR-0002, constitución P11 |
| D9 | BFF en Next.js: el navegador solo llama a `/api/*`; `src/server` maneja la sesión de Cognito (PKCE) en cookies `__Host-` httpOnly y llama al backend con `API_BASE_URL`. | ADR-0003 |
| D10 | Seguridad: CSP con nonce, encabezados de seguridad, validación de `Origin`, sin HTML crudo, matriz OWASP Top 10:2025 por spec. | ADR-0003, constitución P13 |
| D11 | Caché en servidor: catálogo cacheado en el BFF 5 minutos; datos de usuario con `no-store` y caché por usuario solo en el backend. | ADR-0003, constitución P14 |
| D12 | Umbrales: cobertura ≥ 90 % (Vitest v8), mutación ≥ 90 % (StrykerJS), integración con MSW y smoke con Playwright. | ADR-0004, constitución P12 |
| D13 | Todo cambio va en ramas `tipo/NNN-descripcion` con PR a `main`; Amplify conectado solo a `main` sin vistas previas; smoke tras cada despliegue. La estructura inicial vive en `chore/estructura-base`; `main` local quedó en el commit remoto `4e4f215`. | ADR-0005, constitución P15 |
| D14 | Modo local de autenticación en desarrollo: cuando no están configuradas las variables de Cognito fuera de producción, el BFF usa sesión local efímera para probar contra el backend local; en producción falla cerrado si falta Cognito o `AUTH_SESSION_SECRET`. | Sesión 2026-12-13 |
| D15 | CSP con nonce y `'strict-dynamic'` exige render dinámico: el layout raíz llama `connection()`, el middleware pasa la CSP también en la petición para que Next aplique el nonce y el `matcher` excluye las precargas (`next-router-prefetch`) para no disparar el login ni rotar la cookie PKCE. Los enlaces a `/api/auth/*` son `<a>`, no `Link`. | Sesión 2026-12-13 |
| D16 | La mutación (StrykerJS) corre solo en el evento `pull_request` hacia `main` (`github.base_ref == 'main'`), igual que en el back: ni el push de la rama ni el despliegue desde `main` la repiten. Usa `ignoreStatic` (los mutantes estáticos no cuentan en el puntaje) y modo incremental con el archivo guardado en la caché de Actions por rama. | Sesión 2026-12-14 |

## Próximas specs

- 006 Catálogo personal (`/catalogo`), 007 Compartir por WhatsApp con vista pública `/c/<token>` y PDF con `@react-pdf/renderer`, y 008 Conversación con imágenes y dictado (Web Speech API). Specs en borrador; cada una se integra después de su contraparte del back. La 007 mueve las rutas a los grupos `(app)` y `(publico)` sin cambiar URLs; la 008 cambia `Permissions-Policy` a `microphone=(self)` solo en rutas de cotización.
- 002 RAG sobre manuales técnicos (backend en borrador, ADR-0008 del backend). La interfaz mostrará advertencias técnicas con citas por partida y una consulta técnica.

## Bloqueos y riesgos abiertos

- Ningún bloqueo abierto para la spec 001 (desplegada y verificada en producción).
- Spec 004 desplegada en producción ([run 49189090267](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49189090267)); queda pendiente ejecutar T-013 (prueba E2E en producción con dos cuentas reales).
- Spec 005 implementada en `feature/005-busqueda-filtros-resumen` (contrato 0.4.0); queda pendiente revisión/CI/merge del PR, despliegue en Amplify y ejecutar T-010 (smoke contra producción) y T-012 (E2E con dos cuentas reales).

## Bitácora

- 2026-12-14: CI: la mutación corría dos veces por push con PR abierto (eventos `push` y `pull_request`, en grupos de concurrencia distintos) y tardaba de 35 a 38 minutos con 5215 mutantes; 420 estáticos se llevaban cerca del 63 % del tiempo. Ahora corre una vez por PR, con `ignoreStatic` e incremental (D16).
- 2026-12-13: `feature/006-catalogo-personal` (Spec 006 T-002 a T-010, T-013): módulo Clean Architecture `src/modules/catalogo/` (`domain`, `application`, `infrastructure`, `ui`, `index.ts`); `interpretarPrecio` sin aritmética ni regex inseguras, `validarPorcentaje` y `agruparPorLinea`; gateway MSW y `crearLinea` secuencial con resultado por acabado; BFF `/api/catalogo/{personal,materiales,materiales/[categoria]/[clave],ajustes-masivos}` con `Origin`, `zod .strict()`, límite 2 KB, `Idempotency-Key` UUID, `DELETE` 204 y `GET /api/catalogo` en `private, no-store`; página privada `/catalogo` con `connection()`, estado "disponible pronto" en 404, 3 pestañas, edición en línea, interruptor optimista con reversión, diálogos accesibles con trampa de foco, `BotonActualizarPrecios` en `VistaCotizacion`, enlace "Mi catálogo" en `Encabezado` y smoke Playwright `tests/smoke/catalogo.spec.ts`. Verificado: `lint` (0 errores/avisos), `tsc --noEmit`, `test:cobertura` (268 pruebas, 98.96 % líneas, 96.78 % funciones, 96.72 % ramas) y `next build` (20 rutas dinámicas `ƒ`). Pendiente `T-001` (copia de OpenAPI 0.6.0 del back) e integración tras despliegue del back 006.
- 2026-12-14: PR #19 (`feature/006-catalogo-personal`, Spec 006) integrado en `main` (`4d4477c`) y desplegado en AWS Amplify Hosting con CI completo (StrykerJS ≥ 90 %) y smoke Playwright en verde ([run 49242745555](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49242745555)).
- 2026-12-13: `feature/007-compartir-cotizacion` (Spec 007 T-002 a T-013, T-017): reorganización de App Router en `(app)` y `(publico)` sin cambiar URLs ni perder `connection()`/nonce; módulo `perfil` (`/perfil` con `volver` interno validado, teléfono normalizado y vista previa de plantilla); módulo `compartir` (`pendientesLocales`, `armarMensaje`, `asegurarEnlace`, `urlWhatsapp`, `CampoCliente`, `BotonCompartir` con `aria-disabled` enfocable, `PanelPendientes`, `DialogoCompartir` accesible con `window.open` síncrono sin persistir ni enviar teléfono/mensaje, `InsigniaCompartida`, `AvisoDesactualizado`); BFF `/api/perfil`, `/api/cotizaciones/[id]/cliente` y `/api/cotizaciones/[id]/compartido` (`Origin`, `zod .strict()`, `private, no-store`, 204 en DELETE, 0 logs); vista pública `/c/[token]` con `generateMetadata` genérico, 404 uniforme, límite 60/5 min por IP (`limiteIp`) y encabezados `no-referrer`/`X-Robots-Tag`/`private, no-store`; PDF membretado con `@react-pdf/renderer@4.9.2`, fuentes Inter TTF locales con licencia OFL y route handler `/c/[token]/pdf` (Node.js runtime, < 1 MB, 50 partidas con encabezado repetido y pie CFDI). Pendiente: `T-001` (copia del contrato OpenAPI 007 cuando el back 007 despliegue), `T-014` y `T-016` en producción.
- 2026-12-13: `feature/006-catalogo-personal` (Spec 006 T-002 a T-010, T-013): módulo Clean Architecture `src/modules/catalogo/` (`domain`, `application`, `infrastructure`, `ui`, `index.ts`); `interpretarPrecio` sin aritmética ni regex inseguras, `validarPorcentaje` y `agruparPorLinea`; gateway MSW y `crearLinea` secuencial con resultado por acabado; BFF `/api/catalogo/{personal,materiales,materiales/[categoria]/[clave],ajustes-masivos}` con `Origin`, `zod .strict()`, límite 2 KB, `Idempotency-Key` UUID, `DELETE` 204 y `GET /api/catalogo` en `private, no-store`; página privada `/catalogo` con `connection()`, estado "disponible pronto" en 404, 3 pestañas, edición en línea, interruptor optimista con reversión, diálogos accesibles con trampa de foco, `BotonActualizarPrecios` en `VistaCotizacion`, enlace "Mi catálogo" en `Encabezado` y smoke Playwright `tests/smoke/catalogo.spec.ts`.
- 2026-12-13: PR #17 (`feature/005-busqueda-filtros-resumen`) integrado en `main` (`42d2494`) y desplegado en AWS Amplify Hosting con StrykerJS `91.27 %` y smoke Playwright en verde ([run 49202300995](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49202300995)).
- 2026-12-13: specs de interfaz 006, 007 y 008 en borrador (spec, plan, tasks y checklist), alineadas con las specs 006 a 008 del backend.
- 2026-12-13: `feature/005-busqueda-filtros-resumen` (Spec 005 T-001 a T-010, T-013): contrato OpenAPI 0.4.0 sincronizado del backend y tipos regenerados; dominio de filtros y fechas en `America/Mexico_City` (`validarFiltros`, `rangoAtajo`, `nombreMes`, `textoContador`); casos de uso `buscarCotizaciones` y `obtenerResumen` + `AbortSignal` en `http.ts` y gateway MSW; BFF `POST /api/cotizaciones/busquedas` (`Origin`, ≤ 2 KB, `zod` `.strict()`, `private, no-store`, sin registrar cuerpo) y `GET /api/cotizaciones/resumen` + `obtenerResumen` (`server-only`, `no-store`); UI `ResumenCotizaciones` (3 tarjetas-botón), `BarraFiltros` (buscador con debounce 400 ms + panel móvil), `ChipsFiltros`, `EstadoSinResultados`, `useBusquedaCotizaciones` (cancelación con `AbortController`, descarte de respuestas desordenadas, "Seguir buscando", sin `q` en URL ni storage), `useResumen` (refresco al archivar/restaurar) y `/cotizaciones` con `Promise.all` + esqueleto de alto reservado en `loading.tsx`; auditoría T-009 (0 hallazgos) y smoke `tests/smoke/busqueda-filtros.spec.ts`. `lint`, `tsc --noEmit`, `next build` (15 rutas dinámicas `ƒ`) y `test:cobertura` (237 pruebas, 99.60 % líneas/sentencias, 100 % funciones, 96.86 % ramas) en verde.
- 2026-12-13: PR #15 (`feature/004-mis-cotizaciones`) integrado en `main` (`7cbb843`) y desplegado en AWS Amplify Hosting con CI completo (StrykerJS `91.05 %`) y smoke Playwright en verde ([run 49189090267](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49189090267)).

- 2026-12-13: `feature/004-mis-cotizaciones` (Spec 004 T-001 a T-011, T-014): contrato OpenAPI 0.3.0 sincronizado con tipos regenerados; dominio (`ResumenCotizacion`, `formatearFechaRelativa`, `formatearFechaAbsoluta`, `textoPendientes`); casos de uso `listarCotizaciones` y `cambiarArchivo` y gateway MSW; BFF `GET /api/cotizaciones` (zod estricto, 1 renovación ante 401, `private, no-store`) y `PUT /api/cotizaciones/[id]/archivo` (`Origin` obligatorio, ULID, cuerpo ≤ 1 KB); Server Component `/cotizaciones` (`obtenerListaInicial` con `server-only`, `loading.tsx`, `error.tsx`, `metadata`), `ListaCotizaciones`, `TarjetaCotizacion`, `VistasCotizacion`, `EstadoVacio`, `AvisoDeshacer` (8 s con `aria-live`), `useCambiarArchivo`, `AvisoArchivada` + `soloLectura` en `VistaCotizacion`; `EncabezadoApp` con `aria-current="page"` y "Cerrar sesión" como `<a href="/api/auth/logout">` (`GET /api/auth/logout`), inicio y fallback `returnTo` hacia `/cotizaciones`; auditoría de seguridad T-010 (0 hallazgos en 50 archivos) y smoke Playwright en `tests/smoke/cotizaciones.spec.ts`. `lint`, `tsc --noEmit`, `next build` (todas las rutas de usuario en `ƒ`) y `test:cobertura` (186 pruebas, 99.52 % líneas/sentencias, 100 % funciones, 98.04 % ramas) en verde. Pendientes: CI completo + despliegue de PR y T-013 en producción con dos cuentas reales.
- 2026-12-13: `docs/001-cierre-front`: cerrados `T-019`, `T-020`, `T-029`, `T-030` y `T-031` de la spec 001 con evidencia real de AWS Amplify (`d1de0zouhttl5x`, única rama `main`, `enableAutoBuild: false`, `enablePullRequestPreview: false`, `CORS_ORIGINS` verificado en `GET /api/v1/salud`), GitHub Actions `Despliegue` ([run 49177287338](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287338): `115/115` pruebas, `99.77 %` líneas, `92.00 %` StrykerJS, `0` vulnerabilidades, SBOM y smoke Playwright + axe `4 passed`) y `CodeQL` ([run 49177287337](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49177287337)).

- 2026-12-13: `feature/004-paleta-marca` (Spec 004 T-000): tokens de la paleta del logo (`#111e2f`, `#0154d6`, `#0644a4`, `#ebf1fc`, `#f8f8f9`, `#ffffff`, `#dbdde0`, `#646d78`) definidos en `globals.css` sin `--color-acento`, migración completa de los 16 archivos UI en `src/` a tokens semánticos, isotipo con `next/image` y título en `text-marca-marino` en `Encabezado`, y `paleta.test.ts` en verde (`lint` 0 errores/avisos, `tsc`, `build`, 115 pruebas, mutación focalizada 91.73 %).

- 2026-12-13: `feature/001-combos-catalogo-partida`: al editar una partida, línea, acabado y vidrio son combos construidos desde `/api/catalogo` (acabados filtrados por línea; valores fuera del catálogo se conservan marcados). Si la línea llega con el acabado pegado (`linea_2_natural`), se muestra y guarda como `linea_2`. Sin catálogo se vuelve a campos de texto.
- 2026-12-13: `fix/001-csp-nonce-render-dinamico`: producción bloqueaba todo el JavaScript por la CSP (páginas prerenderizadas sin nonce), así que la app no hidrataba ni llamaba al BFF. Corregido con D15 y smoke que exige nonce en todos los `<script>` y cero violaciones de CSP.
- 2026-12-13: creada IaC en AWS CDK C# (`infra/CorteLimpio.Front.Infra`, `3/3` pruebas xUnit + `cdk synth`), bootstrap de CDK en `us-east-2` (`158868409863`) y primer despliegue de `CorteLimpioFrontStack` con `AmplifyAppId = d1de0zouhttl5x` (`https://main.d1de0zouhttl5x.amplifyapp.com`), `EnableAutoBuild = false` y webhook para `main`.
- 2026-12-13: alineación del frontend al backend v0.2.1 (pendiente de commit): OpenAPI 0.2.1 y `tipos.ts`, `Idempotency-Key` UUID regenerado al editar descripción o cliente y ante `409 IDEMPOTENCIA_EN_CONFLICTO`, rechazo en BFF si falta `Idempotency-Key` o cuerpo > 16 KB, `429` sin `Retry-After` usando `5` s, scopes `openid email profile` y cookie de sesión de 7 días para renovar `access_token` expirados. Verificado con `lint`, `tsc --noEmit`, `build` y `test:cobertura` (66/66 pruebas).

- 2026-12-13: implementada la spec 001 en `chore/estructura-base` (`T-001` a `T-018`, `T-021` a `T-028`, más `.github/workflows/calidad.yml` para `T-030`). `npm run lint`, `npm run build`, `npm audit --omit=dev` y `npm run test:cobertura` (63 pruebas; 98.03 % líneas, 91.90 % ramas) en verde.
- 2026-12-12: estructura documental SDD, ADR-0001 y spec 001 creadas. Remote `origin` alineado.
- 2026-12-12: reestructura a Clean Architecture (ADR-0002) con proyecto CDK y pruebas de arquitectura.
- 2026-12-12: ADR-0003 (seguridad, BFF y caché) y ADR-0004 (pruebas); principios P12 a P14.
