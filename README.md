# Corte Limpio — Frontend

Copiloto inteligente de cotización para talleres de vidriería y cancelería. Proyecto de la vertical "Copilotos inteligentes" del Hackathon AWS / Código Facilito.

## Rol de este repositorio

Interfaz web donde el taller gestiona su operación completa desde el navegador o el celular:

- **Mis cotizaciones (`/cotizaciones`):** tablero de resumen en tres tarjetas, buscador con debounce de 400 ms, filtros por estado y fecha, vistas "Activas" y "Archivadas", paginación "Cargar más" / "Seguir buscando" y archivo reversible con "Deshacer" (8 s).
- **Nueva cotización y edición (`/cotizar`, `/cotizaciones/[id]`):** captura de trabajos nuevos con generación de borrador por copiloto, edición de partidas con catálogo en combos, actualización a precios actuales, preguntas aclaratorias y totales calculados siempre por el servidor.
- **Mi catálogo (`/catalogo`):** administración del catálogo personal de líneas de aluminio, vidrios y herrajes con edición de precios en línea, activación/desactivación optimista, alta de líneas con acabados y ajustes masivos porcentuales.
- **Mi taller (`/perfil`):** configuración del nombre del taller, teléfono de WhatsApp, correo, ciudad, vigencia, condiciones comerciales y plantilla personalizable de mensaje con marcadores y vista previa en vivo.
- **Compartir por WhatsApp y vista pública (`/c/[token]` y `/c/[token]/pdf`):** validación de pendientes antes de compartir, diálogo de envío nativo por WhatsApp (sin almacenar teléfono ni mensaje), enlace público de solo lectura con 404 uniforme y descarga de PDF membretado con `@react-pdf/renderer` (fuentes Inter locales OFL, encabezado repetido y pie CFDI).

Usa un BFF propio (route handlers de Next.js en `src/server/`) que administra la sesión de Cognito en cookies `__Host-` `httpOnly` cifradas con AES-256-GCM y llama al API del backend; el navegador nunca ve tokens.

Repositorio hermano (backend .NET 10 + AWS CDK): https://github.com/Elrorro334/aws-hack-corte-limpio-back

## Arquitectura

Clean Architecture por módulo ([ADR-0002](docs/adr/0002-clean-architecture-frontend.md)):

- `src/app/` compone las rutas de Next.js divididas en grupos `(app)` (privadas, con encabezado autenticado) y `(publico)` (vista pública `/c/[token]` y PDF `/c/[token]/pdf` sin navegación privada ni cookies de sesión).
- `src/modules/<modulo>/` encapsula cada dominio (`cotizaciones`, `catalogo`, `perfil`, `compartir`) en capas `domain`, `application`, `infrastructure` y `ui`, expuestas solo por `index.ts`.
- `src/server/` concentra el BFF (`auth`, `api`, `catalogo`, `cotizaciones`, `perfil`, `publico`, `pdf`, `seguridad`) marcado con `server-only`.
- La regla de dependencia entre capas y módulos se verifica automáticamente en `npm run lint` con `eslint-plugin-boundaries`.

## Calidad y seguridad

- **Pruebas:** cobertura ≥ 90 % (Vitest v8), mutación ≥ 90 % (StrykerJS en todas las ramas y PRs), integración con MSW, auditoría de paleta (`paleta.test.ts`) y smoke + accesibilidad (`axe-core`) con Playwright ([ADR-0004](docs/adr/0004-estrategia-de-pruebas.md)).
- **Seguridad nivel fintech:** BFF con Cognito PKCE (`S256`) y MFA TOTP obligatorio, cookies `__Host-` `httpOnly`/`SameSite=Strict`, CSP estricta con `nonce` dinámico (`connection()`), validación de `Origin` en todas las mutaciones, validación estricta con `zod .strict()`, `Cache-Control: private, no-store` en datos de usuario y rutas públicas, límite de tasa por IP en vista pública y PDF, sin HTML crudo y matriz OWASP Top 10:2025 por spec ([ADR-0003](docs/adr/0003-bff-seguridad-y-cache.md)).

## Stack

- Next.js 16 (App Router) con TypeScript y React 19
- Tailwind CSS v4 en modo claro con tokens semánticos de la paleta de marca
- `@react-pdf/renderer` para generación de PDF membretado en servidor (Node.js runtime)
- Vitest + Testing Library + MSW + StrykerJS + Playwright + axe-core
- AWS Amplify Hosting (`WEB_COMPUTE` SSR + BFF) en `us-east-2`
- AWS CDK en C# (`infra/CorteLimpio.Front.Infra`)

## Infraestructura en AWS

![Infraestructura de Corte Limpio en AWS](docs/arquitectura/infraestructura-aws.svg)

El stack del frontend se define con AWS CDK en C# (`infra/CorteLimpio.Front.Infra`) en `us-east-2` y se conecta con el stack del backend (`CorteLimpioStack`).

**Stack `CorteLimpioFrontStack` (frontend)**

| Servicio | Recurso | Para qué |
|----------|---------|----------|
| AWS Amplify Hosting | App `corte-limpio-front` (`WEB_COMPUTE`, rama `main`) | Compila y ejecuta Next.js SSR, la generación de PDF (`/c/[token]/pdf`) y el BFF (`/api/auth/*`, `/api/catalogo/*`, `/api/cotizaciones/*`, `/api/perfil`); auto-build y previews desactivados, publicación controlada vía webhook. |
| AWS IAM | Roles `corte-limpio-front-amplify-build` y `corte-limpio-front-amplify-ssr` | Rol de build de Amplify y rol de ejecución SSR con mínimo privilegio limitado a CloudWatch Logs (`/aws/amplify/*`). |
| Amazon CloudWatch Logs | Log group de SSR bajo `/aws/amplify/*` | Registros de ejecución del BFF y del servidor Next.js sin datos personales ni secretos. |
| Variables de servidor | Inyectadas en la rama `main` | `API_BASE_URL`, `APP_BASE_URL`, `COGNITO_DOMAIN`, `COGNITO_CLIENT_ID`, `COGNITO_ISSUER` y `AUTH_SESSION_SECRET`. |

**Servicios conectados del backend (`CorteLimpioStack`)**

| Servicio | Para qué |
|----------|----------|
| Amazon Cognito | Login administrado en español con diseño de marca, PKCE (`S256`) y MFA TOTP obligatorio; el BFF guarda los tokens solo en cookies `__Host-` cifradas con AES-256-GCM. |
| AWS WAF + Amazon API Gateway | Reglas administradas de AWS + cuota/throttling (`20` req/s, ráfaga `40`, límite `16 KB`) delante del stage `api` y rutas `/v1/...`. |
| AWS Lambda + Bedrock + DynamoDB | API .NET 10, interpretación con Claude Haiku 4.5 + Guardrail, persistencia/caché/idempotencia en DynamoDB cifrada con KMS. |

- **URL pública del frontend:** `https://main.d1de0zouhttl5x.amplifyapp.com`
- **URL base del API:** `https://x53zup7yw2.execute-api.us-east-2.amazonaws.com/api/` (por ejemplo, `GET {URL}v1/salud`)
- **CI y despliegue continuo:**
  - En **todas las ramas y PRs** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) corre la puerta completa: `lint`, `typecheck`, pruebas con cobertura ≥ 90 %, `build`, `npm audit --omit=dev --audit-level=high`, SBOM, SonarCloud (`lcov`), mutación con StrykerJS ≥ 90 %, gitleaks, CodeQL y `cdk synth`.
  - En **cada push a `main`** ([`.github/workflows/despliegue.yml`](.github/workflows/despliegue.yml)) corre el CI de `main` (omitiendo mutación ya verificada en rama y PR), dispara el webhook de Amplify y ejecuta el smoke + accesibilidad (`axe-core`) con Playwright contra producción.

El diagrama usa los [iconos oficiales de arquitectura de AWS](https://aws.amazon.com/architecture/icons/) (paquete del 31 de julio de 2025).

## Estructura documental

| Ruta | Contenido |
|------|-----------|
| `constitution.md` | Principios y reglas no negociables |
| `AGENTS.md` | Reglas operativas para agentes y orden de lectura |
| `memory.md` | Estado vivo, entorno y decisiones |
| `docs/adr/` | Registro de decisiones de arquitectura |
| `specs/` | Especificaciones SDD, plantillas y registro de requisitos |
| `specs/001-cotizacion-copiloto/` | Spec 001: captura, borrador con copiloto, edición y copia del contrato `contracts/openapi.yaml` |
| `specs/004-mis-cotizaciones/` | Spec 004: gestor e historial personal (`/cotizaciones`), archivo, navegación y paleta de marca |
| `specs/005-busqueda-filtros-resumen/` | Spec 005: tablero de resumen, buscador, filtros por estado/fecha y BFF de búsqueda/resumen |
| `specs/006-catalogo-personal/` | Spec 006: catálogo personal de precios, líneas, vidrios, herrajes y ajustes masivos (`/catalogo`) |
| `specs/007-compartir-cotizacion/` | Spec 007: perfil del taller (`/perfil`), compartir por WhatsApp, vista pública (`/c/[token]`) y PDF membretado |
| `specs/008-conversacion-imagenes-voz/` | Spec 008: cotización conversacional multi-turno, adjunto de hasta 3 imágenes y dictado por voz |

## Comandos principales

```bash
npm ci --ignore-scripts
npm run dev              # Servidor local en http://localhost:3000
npm run lint             # ESLint + reglas de fronteras Clean Architecture
npm run typecheck        # Verificación estricta de TypeScript
npm run test:cobertura   # Vitest con cobertura >= 90 %
npm run test:mutacion    # StrykerJS con umbral >= 90 %
npm run build            # Compilación de producción Next.js
```

## Configuración

Crea un `.env.local` (no se versiona) con las variables de servidor que lista `.env.example` (URL del API y datos públicos del cliente de Cognito). En Amplify se configuran como variables de entorno; la llave de cifrado de cookies (`AUTH_SESSION_SECRET`) se guarda como secreto del entorno.

No hay secretos en este repositorio.
