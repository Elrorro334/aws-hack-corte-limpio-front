# Corte Limpio — Frontend

Copiloto inteligente de cotización para talleres de vidriería y cancelería. Proyecto de la vertical "Copilotos inteligentes" del Hackathon AWS / Código Facilito.

## Rol de este repositorio

Interfaz web donde el taller describe el trabajo en lenguaje natural, revisa el borrador que arma el copiloto, responde preguntas aclaratorias, corrige partidas y ve los totales. Consume el API del backend por la variable de entorno `NEXT_PUBLIC_API_BASE_URL`.

Repositorio hermano (backend .NET 10 + AWS CDK): https://github.com/Elrorro334/aws-hack-corte-limpio-back

## Arquitectura

Clean Architecture por módulo ([ADR-0002](docs/adr/0002-clean-architecture-frontend.md)): `src/app` compone las rutas, y cada módulo en `src/modules/<modulo>/` tiene `domain`, `application`, `infrastructure` y `ui`. La regla de dependencia se verifica con `npm run lint`.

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

Crea un `.env.local` (no se versiona) con:

```
NEXT_PUBLIC_API_BASE_URL=
```

No hay secretos en este repositorio.
