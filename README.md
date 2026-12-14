# Corte Limpio — Frontend

Copiloto inteligente de cotización para talleres de vidriería y cancelería. Proyecto de la vertical "Copilotos inteligentes" del Hackathon AWS / Código Facilito.

## Rol de este repositorio

Interfaz web donde el taller consulta y filtra su historial personal en `/cotizaciones` ("Mis cotizaciones", con tablero de resumen en tres tarjetas, buscador con debounce de 400 ms, filtros por estado y fecha, vistas "Activas" y "Archivadas", paginación "Cargar más" / "Seguir buscando" y archivo reversible con "Deshacer"), describe trabajos nuevos en `/cotizar`, revisa el borrador que arma el copiloto, responde preguntas aclaratorias, corrige partidas y ve los totales. Usa un BFF propio (route handlers de Next.js) que maneja la sesión de Cognito en cookies `__Host-` httpOnly y llama al API del backend; el navegador nunca ve tokens.

Repositorio hermano (backend .NET 10 + AWS CDK): https://github.com/Elrorro334/aws-hack-corte-limpio-back

## Arquitectura

Clean Architecture por módulo ([ADR-0002](docs/adr/0002-clean-architecture-frontend.md)): `src/app` compone las rutas, y cada módulo en `src/modules/<modulo>/` tiene `domain`, `application`, `infrastructure` y `ui`. La regla de dependencia se verifica con `npm run lint`.

## Calidad y seguridad

Cobertura y mutación ≥ 90 % ([ADR-0004](docs/adr/0004-estrategia-de-pruebas.md)); seguridad nivel fintech con BFF, CSP y OWASP Top 10:2025 ([ADR-0003](docs/adr/0003-bff-seguridad-y-cache.md)).

## Stack

- Next.js 16 (App Router) con TypeScript y React
- Tailwind CSS en modo claro
- AWS Amplify Hosting (`WEB_COMPUTE` SSR + BFF) en `us-east-2`
- AWS CDK en C# (`infra/CorteLimpio.Front.Infra`)

## Infraestructura en AWS

![Infraestructura de Corte Limpio en AWS](docs/arquitectura/infraestructura-aws.svg)

El stack del frontend se define con AWS CDK en C# (`infra/CorteLimpio.Front.Infra`) en `us-east-2` y se conecta con el stack del backend (`CorteLimpioStack`).

**Stack `CorteLimpioFrontStack` (frontend)**

| Servicio | Recurso | Para qué |
|----------|---------|----------|
| AWS Amplify Hosting | App `corte-limpio-front` (`WEB_COMPUTE`, rama `main`) | Compila y ejecuta Next.js SSR y el BFF (`/api/auth/*`, `/api/catalogo`, `/api/cotizaciones/*`); auto-build y previews desactivados, publicación controlada vía webhook. |
| AWS IAM | Roles `corte-limpio-front-amplify-build` y `corte-limpio-front-amplify-ssr` | Rol de build de Amplify y rol de ejecución SSR con mínimo privilegio limitado a CloudWatch Logs (`/aws/amplify/*`). |
| Amazon CloudWatch Logs | Log group de SSR bajo `/aws/amplify/*` | Registros de ejecución del BFF y del servidor Next.js. |
| Variables de servidor | Inyectadas en la rama `main` | `API_BASE_URL`, `APP_BASE_URL`, `COGNITO_DOMAIN`, `COGNITO_CLIENT_ID`, `COGNITO_ISSUER` y `AUTH_SESSION_SECRET`. |

**Servicios conectados del backend (`CorteLimpioStack`)**

| Servicio | Para qué |
|----------|----------|
| Amazon Cognito | Login administrado con PKCE (`S256`) y MFA TOTP obligatorio; el BFF guarda los tokens solo en cookies `__Host-` cifradas con AES-256-GCM. |
| AWS WAF + Amazon API Gateway | Reglas administradas de AWS + cuota/throttling (`20` req/s, ráfaga `40`, límite `16 KB`) delante del stage `api` y rutas `/v1/...`. |
| AWS Lambda + Bedrock + DynamoDB | API .NET 10, interpretación con Claude Haiku 4.5 + Guardrail, persistencia/caché/idempotencia en DynamoDB cifrada con KMS. |

- **URL pública del frontend:** `https://main.d1de0zouhttl5x.amplifyapp.com`
- **URL base del API:** `https://x53zup7yw2.execute-api.us-east-2.amazonaws.com/api/` (por ejemplo, `GET {URL}v1/salud`)
- **Despliegue continuo:** en cada push a `main` ([`.github/workflows/despliegue.yml`](.github/workflows/despliegue.yml)) corre CI completo (`lint`, `typecheck`, pruebas ≥ 90 %, StrykerJS ≥ 90 %, `npm audit`, SBOM, SonarCloud con cobertura `lcov`, gitleaks, CodeQL y `cdk synth`), dispara el webhook de Amplify y ejecuta las pruebas de smoke + accesibilidad (`axe-core`) con Playwright.

El diagrama usa los [iconos oficiales de arquitectura de AWS](https://aws.amazon.com/architecture/icons/) (paquete del 31 de julio de 2025).

## Estructura documental

| Ruta | Contenido |
|------|-----------|
| `constitution.md` | Principios y reglas no negociables |
| `AGENTS.md` | Reglas operativas para agentes y orden de lectura |
| `memory.md` | Estado vivo, entorno y decisiones |
| `docs/adr/` | Registro de decisiones de arquitectura |
| `specs/` | Especificaciones SDD, plantillas y registro de requisitos |
| `specs/001-cotizacion-copiloto/` | Spec 001 con la copia del contrato `contracts/openapi.yaml` (v0.4.0) |
| `specs/004-mis-cotizaciones/` | Spec 004: gestor e historial personal (`/cotizaciones`), archivo y navegación |
| `specs/005-busqueda-filtros-resumen/` | Spec 005: tablero de resumen, buscador, filtros por estado/fecha y BFF de búsqueda/resumen |

## Configuración

Crea un `.env.local` (no se versiona) con las variables de servidor que lista `.env.example` (URL del API y datos públicos del cliente de Cognito). En Amplify se configuran como variables de entorno; la llave de cifrado de cookies se guarda como secreto del entorno.

No hay secretos en este repositorio.
