# memory.md — Estado vivo del proyecto (frontend)

Última actualización: 2026-12-13

## Estado actual

- Fase: implementación y alineación de la spec `001-cotizacion-copiloto` al contrato 0.2.1 del backend en `chore/estructura-base` (cambios de alineación sin commit en el árbol de trabajo).
- Código: aplicación Next.js 16 (App Router, TypeScript) con Tailwind CSS v4 en modo claro y Clean Architecture por módulo (`domain`, `application`, `infrastructure`, `ui`, `index.ts`), BFF en `src/server` (`auth` PKCE `openid email profile` con cookies `__Host-` cifradas de 7 días para refresh y lectura tras expirar el access token de 1 h, `api/clienteBackend.ts`, `api/respuestaBff.ts` con límite de 16 KB, `cache/catalogo.ts`, `seguridad/`), `middleware.ts` con CSP por nonce, rutas `/cotizar`, `/cotizaciones/[id]`, `/sesion-cerrada` y `/api/*`, `amplify.yml` para Next.js 16 SSR, IaC con AWS CDK en C# (`infra/CorteLimpio.Front.Infra` con `CorteLimpioFrontStack`: `AWS::Amplify::App` `WEB_COMPUTE` + `Branch` `main` sin auto-build/previews + `Webhook` + rol SSR de mínimo privilegio), y CI/CD en `.github/workflows/{ci,codeql,despliegue}.yml`.
- Alineación 0.2.1: contrato OpenAPI 0.2.1 sincronizado (`409 IDEMPOTENCIA_EN_CONFLICTO` en `POST /v1/cotizaciones/borradores`), tipos regenerados, validación obligatoria de `Idempotency-Key` UUID con reuso solo ante errores reintentables sin cambio de descripción/cliente e invalidación tras edición o `409`, BFF rechazando `POST /api/cotizaciones/borradores` sin `Idempotency-Key` y cuerpos > 16 KB con `400`, y fallback de `5` segundos ante `429` sin `Retry-After`.
- Calidad verificada: `npm run lint` (0 errores/advertencias), `npx tsc --noEmit`, `npm run build` (11 rutas) y `npm run test:cobertura` (66/66 pruebas en verde; 97.31 % líneas/sentencias, 92.34 % ramas, 96.21 % funciones).
- Pendiente: corrida completa de StrykerJS en CI Linux, `npx playwright install chromium` para correr `tests/smoke/cotizador.spec.ts` en local, y despliegue en AWS Amplify Hosting (`T-020`, `T-029`) cuando el backend publique su URL y Cognito.

## Entorno

| Elemento | Valor |
|----------|-------|
| Carpeta local base | `C:\Users\Rodrigo\Desktop\aws-hackaton` |
| Frontend local | `aws-hackaton-front` |
| Backend local | `aws-hackaton-back` |
| Repo frontend | https://github.com/Elrorro334/aws-hack-corte-limpio-front.git |
| Repo backend | https://github.com/Elrorro334/aws-hack-corte-limpio-back.git |
| Rama principal | `main` (única que despliega) |
| Rama de trabajo actual | `chore/estructura-base` |
| Región AWS | `us-east-2` (US East, Ohio) |
| Fecha de entrega | 2026-12-14 |
| URL del frontend (Amplify `main`) | `https://main.d1de0zouhttl5x.amplifyapp.com` (app `d1de0zouhttl5x`, stack `CorteLimpioFrontStack`) |
| URL del API | Pendiente hasta el primer `cdk deploy` del backend (`API_BASE_URL` en servidor) |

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

## Próximas specs

- 002 RAG sobre manuales técnicos (backend en borrador, ADR-0008 del backend). La interfaz mostrará advertencias técnicas con citas por partida y una consulta técnica.

## Bloqueos y riesgos abiertos

- Ya quedó desplegado `CorteLimpioFrontStack` en `us-east-2` (`AmplifyAppId = d1de0zouhttl5x`, `AmplifyUrl = https://main.d1de0zouhttl5x.amplifyapp.com`, webhook `f3083a22-d78d-4a38-bfd4-d7da4237bad5`, `EnableAutoBuild = false`). Falta configurar el entorno `produccion` en GitHub (`AMPLIFY_DEPLOY_WEBHOOK`, `SMOKE_BASE_URL`) y, cuando el backend despliegue su stack, actualizar los parámetros `ApiBaseUrl`, `CognitoDomain`, `CognitoClientId` y `CognitoIssuer` de `CorteLimpioFrontStack` vía `cdk deploy`.
- El backend todavía requiere despliegue desde `main` y semilla del catálogo para pruebas punta a punta con WAF, cuota (30/h) y guardrail reales.
- El dominio de Amplify (`https://main.d1de0zouhttl5x.amplifyapp.com`) debe registrarse en `CORS_ORIGINS` del backend y como URL de retorno (`/api/auth/callback` y `/sesion-cerrada`) del cliente de Cognito.
- Para correr `tests/smoke/cotizador.spec.ts` en local falta instalar Chromium (`npx playwright install chromium`).
- Falta completar la corrida de StrykerJS en CI Linux (se canceló localmente tras validar `22/243` mutantes por tiempo en Windows).

## Bitácora

- 2026-12-13: `feature/004-mis-cotizaciones` (Spec 004 T-001 a T-011, T-014): contrato OpenAPI 0.3.0 sincronizado con tipos regenerados; dominio (`ResumenCotizacion`, `formatearFechaRelativa`, `formatearFechaAbsoluta`, `textoPendientes`); casos de uso `listarCotizaciones` y `cambiarArchivo` y gateway MSW; BFF `GET /api/cotizaciones` (zod estricto, 1 renovación ante 401, `private, no-store`) y `PUT /api/cotizaciones/[id]/archivo` (`Origin` obligatorio, ULID, cuerpo ≤ 1 KB); Server Component `/cotizaciones` (`obtenerListaInicial` con `server-only`, `loading.tsx`, `error.tsx`, `metadata`), `ListaCotizaciones`, `TarjetaCotizacion`, `VistasCotizacion`, `EstadoVacio`, `AvisoDeshacer` (8 s con `aria-live`), `useCambiarArchivo`, `AvisoArchivada` + `soloLectura` en `VistaCotizacion`; `EncabezadoApp` con `aria-current="page"` y "Cerrar sesión" como `<a href="/api/auth/logout">` (`GET /api/auth/logout`), inicio y fallback `returnTo` hacia `/cotizaciones`; auditoría de seguridad T-010 (0 hallazgos en 50 archivos) y smoke Playwright en `tests/smoke/cotizaciones.spec.ts`. `lint`, `tsc --noEmit`, `next build` (todas las rutas de usuario en `ƒ`) y `test:cobertura` (186 pruebas, 99.52 % líneas/sentencias, 100 % funciones, 98.04 % ramas) en verde. Pendientes: CI completo + despliegue de PR y T-013 en producción con dos cuentas reales.

- 2026-12-13: `feature/004-paleta-marca` (Spec 004 T-000): tokens de la paleta del logo (`#111e2f`, `#0154d6`, `#0644a4`, `#ebf1fc`, `#f8f8f9`, `#ffffff`, `#dbdde0`, `#646d78`) definidos en `globals.css` sin `--color-acento`, migración completa de los 16 archivos UI en `src/` a tokens semánticos, isotipo con `next/image` y título en `text-marca-marino` en `Encabezado`, y `paleta.test.ts` en verde (`lint` 0 errores/avisos, `tsc`, `build`, 115 pruebas, mutación focalizada 91.73 %).

- 2026-12-13: `feature/001-combos-catalogo-partida`: al editar una partida, línea, acabado y vidrio son combos construidos desde `/api/catalogo` (acabados filtrados por línea; valores fuera del catálogo se conservan marcados). Si la línea llega con el acabado pegado (`linea_2_natural`), se muestra y guarda como `linea_2`. Sin catálogo se vuelve a campos de texto.
- 2026-12-13: `fix/001-csp-nonce-render-dinamico`: producción bloqueaba todo el JavaScript por la CSP (páginas prerenderizadas sin nonce), así que la app no hidrataba ni llamaba al BFF. Corregido con D15 y smoke que exige nonce en todos los `<script>` y cero violaciones de CSP.
- 2026-12-13: creada IaC en AWS CDK C# (`infra/CorteLimpio.Front.Infra`, `3/3` pruebas xUnit + `cdk synth`), bootstrap de CDK en `us-east-2` (`158868409863`) y primer despliegue de `CorteLimpioFrontStack` con `AmplifyAppId = d1de0zouhttl5x` (`https://main.d1de0zouhttl5x.amplifyapp.com`), `EnableAutoBuild = false` y webhook para `main`.
- 2026-12-13: alineación del frontend al backend v0.2.1 (pendiente de commit): OpenAPI 0.2.1 y `tipos.ts`, `Idempotency-Key` UUID regenerado al editar descripción o cliente y ante `409 IDEMPOTENCIA_EN_CONFLICTO`, rechazo en BFF si falta `Idempotency-Key` o cuerpo > 16 KB, `429` sin `Retry-After` usando `5` s, scopes `openid email profile` y cookie de sesión de 7 días para renovar `access_token` expirados. Verificado con `lint`, `tsc --noEmit`, `build` y `test:cobertura` (66/66 pruebas).

- 2026-12-13: implementada la spec 001 en `chore/estructura-base` (`T-001` a `T-018`, `T-021` a `T-028`, más `.github/workflows/calidad.yml` para `T-030`). `npm run lint`, `npm run build`, `npm audit --omit=dev` y `npm run test:cobertura` (63 pruebas; 98.03 % líneas, 91.90 % ramas) en verde.
- 2026-12-12: estructura documental SDD, ADR-0001 y spec 001 creadas. Remote `origin` alineado.
- 2026-12-12: reestructura a Clean Architecture (ADR-0002) con proyecto CDK y pruebas de arquitectura.
- 2026-12-12: ADR-0003 (seguridad, BFF y caché) y ADR-0004 (pruebas); principios P12 a P14.
