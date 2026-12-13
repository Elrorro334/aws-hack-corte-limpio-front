# Corte Limpio — Frontend

Copiloto inteligente de cotización para talleres de vidriería y cancelería. Proyecto de la vertical "Copilotos inteligentes" del Hackathon AWS / Código Facilito.

## Rol de este repositorio

Interfaz web donde el taller describe el trabajo en lenguaje natural, revisa el borrador que arma el copiloto, responde preguntas aclaratorias, corrige partidas y ve los totales. Usa un BFF propio (route handlers de Next.js) que maneja la sesión de Cognito en cookies httpOnly y llama al API del backend; el navegador nunca ve tokens.

Repositorio hermano (backend .NET 10 + AWS CDK): https://github.com/Elrorro334/aws-hack-corte-limpio-back

## Arquitectura

Clean Architecture por módulo ([ADR-0002](docs/adr/0002-clean-architecture-frontend.md)): `src/app` compone las rutas, y cada módulo en `src/modules/<modulo>/` tiene `domain`, `application`, `infrastructure` y `ui`. La regla de dependencia se verifica con `npm run lint`.

## Calidad y seguridad

Cobertura y mutación ≥ 90 % ([ADR-0004](docs/adr/0004-estrategia-de-pruebas.md)); seguridad nivel fintech con BFF, CSP y OWASP Top 10:2025 ([ADR-0003](docs/adr/0003-bff-seguridad-y-cache.md)).

## Stack

- Next.js (App Router) con TypeScript
- Tailwind CSS en modo claro
- AWS Amplify Hosting en `us-east-2`

## Estructura documental

| Ruta | Contenido |
|------|-----------|
| `constitution.md` | Principios y reglas no negociables |
| `AGENTS.md` | Reglas operativas para agentes y orden de lectura |
| `memory.md` | Estado vivo, entorno y decisiones |
| `docs/adr/` | Registro de decisiones de arquitectura |
| `specs/` | Especificaciones SDD, plantillas y registro de requisitos |
| `specs/001-cotizacion-copiloto/` | Spec activa con la copia del contrato `contracts/openapi.yaml` |

## Configuración

Crea un `.env.local` (no se versiona) con las variables de servidor que lista `.env.example` (URL del API y datos públicos del cliente de Cognito). En Amplify se configuran como variables de entorno; la llave de cifrado de cookies se guarda como secreto del entorno.

No hay secretos en este repositorio.
