# memory.md — Estado vivo del proyecto (frontend)

Última actualización: 2026-12-12

## Estado actual

- Fase: arranque. Estructura documental SDD creada y spec `001-cotizacion-copiloto` activa en estado Borrador.
- Código: aún no existe la aplicación Next.js. Se crea en la tarea T-001 directamente con la estructura de Clean Architecture.
- Siguiente paso: ejecutar `specs/001-cotizacion-copiloto/tasks.md` desde T-001.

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
| URL del API | Pendiente hasta el primer `cdk deploy` del backend |

## Stack

Next.js (App Router, TypeScript) · Tailwind CSS en modo claro · AWS Amplify Hosting. Backend: .NET 10 en Lambda, API Gateway HTTP API, Bedrock, DynamoDB, CDK C#.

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

## Próximas specs

- 002 RAG sobre manuales técnicos (backend en borrador, ADR-0008 del backend). La interfaz mostrará advertencias técnicas con citas por partida y una consulta técnica.

## Bloqueos y riesgos abiertos

- Falta la URL del API desplegado para conectar la app.
- El dominio de Amplify debe registrarse en `CORS_ORIGINS` del backend y como URL de retorno del cliente de Cognito.
- El contrato pasó a 0.2.0 (seguridad, 401, 422, 429, `Idempotency-Key`); la copia local ya está sincronizada.

## Bitácora

- 2026-12-12: estructura documental SDD, ADR-0001 y spec 001 creadas. Remote `origin` alineado.
- 2026-12-12: ADR-0002 de Clean Architecture; plan y tareas de la spec 001 reorganizados por capas.
- 2026-12-12: ADR-0003 (BFF, seguridad y caché) y ADR-0004 (pruebas); principios P12 a P14.
