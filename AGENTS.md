# AGENTS.md — Reglas operativas para agentes (frontend)

Este archivo aplica a cualquier agente de IA o persona que trabaje en este repositorio.

## 1. Orden de lectura obligatorio

1. `constitution.md`
2. `AGENTS.md` (este archivo)
3. `memory.md`
4. `docs/adr/README.md` y los ADR aceptados
5. `specs/README.md` y `specs/requirements.md`
6. La spec activa: `spec.md` → `plan.md` → `tasks.md` → `checklist.md` → `contracts/`

No se escribe código sin haber leído la spec activa y su plan.

## 2. Ejecución incremental

- Trabaja una tarea de `tasks.md` a la vez, en el orden indicado, y márcala al terminar.
- Cada tarea referencia al menos un requisito (`FR-NNN-nn` o `NFR-NNN-nn`). Sin requisito, no hay tarea.
- Un commit por tarea o por unidad lógica menor, con Conventional Commits.
- Ideas nuevas van a una spec nueva `specs/NNN-nombre/` creada con `specs/_templates/`, nunca a la spec activa.
- Decisiones relevantes van a un ADR y se resumen en `memory.md`.
- Al cerrar una sesión de trabajo, actualiza `memory.md`.

## 3. Stack

| Capa | Tecnología |
|------|------------|
| Framework | Next.js (App Router) con TypeScript |
| Arquitectura | Clean Architecture por módulo (ADR-0002) |
| Estilos | Tailwind CSS, solo modo claro |
| Conexión al API | BFF en `src/server` y `/api/*`; URL del backend en `API_BASE_URL` (solo servidor) |
| Autenticación | Cognito managed login, Authorization Code + PKCE, sesión en cookies `__Host-` httpOnly |
| Pruebas | Vitest, Testing Library, MSW, StrykerJS, Playwright (ADR-0004) |
| Contrato | `specs/001-cotizacion-copiloto/contracts/openapi.yaml` (copia del backend) |
| Hosting | AWS Amplify Hosting en `us-east-2` |

## 4. Estructura y regla de dependencia (ADR-0002)

```
src/app/                          Rutas de Next.js: solo composición
src/modules/<modulo>/domain/      Tipos y reglas puras del módulo
src/modules/<modulo>/application/ Casos de uso y puertos (gateways)
src/modules/<modulo>/infrastructure/  Gateways HTTP y mapeo de DTOs
src/modules/<modulo>/ui/          Componentes y hooks de React
src/modules/<modulo>/index.ts     Composición y API pública del módulo
src/shared/core|infrastructure|ui Piezas compartidas
src/server/                       BFF: auth, cliente al backend, caché y seguridad (server-only)
src/app/api/                      Route handlers delgados del BFF
```

- `domain` no importa React, Next.js ni HTTP.
- `application` importa solo `domain` y `shared/core`.
- `infrastructure` implementa los puertos de `application` llamando a `/api/*` del mismo origen; es el único lugar del cliente con `fetch`.
- Solo `src/server` habla con el backend, maneja tokens y usa los tipos generados del contrato; nunca se importa desde componentes cliente.
- `ui` usa casos de uso a través del `index.ts` del módulo, nunca `infrastructure`.
- `app/` no contiene lógica: compone la UI de los módulos.
- Un módulo nuevo es una carpeta nueva en `src/modules/`. Los módulos se comunican solo por su `index.ts`.
- `npm run lint` (con `eslint-plugin-boundaries`) debe pasar siempre.

## 4.1 Flujo de ramas y despliegue (P15, ADR-0005)

- Nunca trabajes directo en `main`. Crea una rama desde `main` actualizado: `tipo/NNN-descripcion-corta` (por ejemplo `feature/001-generar-borrador`), donde `NNN` es la spec.
- Tipos: `feature/`, `fix/`, `chore/`, `docs/`, `refactor/`, `test/`.
- Commits pequeños con Conventional Commits dentro de la rama; rebase sobre `main` antes de abrir el PR.
- Pull request hacia `main` con: spec y tareas que cubre, evidencia de pruebas, cobertura y mutación, y matriz OWASP actualizada.
- Se integra con rebase (historia lineal) solo con CI en verde y revisión aprobada. La rama se borra al integrar.
- Solo `main` despliega. Ninguna rama ejecuta despliegues ni crea recursos en AWS.
- Si `main` falla tras el despliegue, se corrige con una rama `fix/` o se revierte con un PR de `git revert`; nunca con force push.

## 5. Umbrales de calidad (P12, ADR-0004)

- Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias, y puntaje de mutación ≥ 90 %.
- Toda tarea incluye pruebas unitarias; todo route handler y gateway, pruebas de integración con MSW; toda ruta crítica, smoke con Playwright.
- `npm run calidad` en verde antes de integrar. No se baja un umbral sin ADR.

## 6. Reglas de seguridad (P13, ADR-0003)

- Revisa la matriz OWASP Top 10:2025 del plan antes de implementar.
- Nunca guardes tokens en `localStorage`, `sessionStorage` ni en estado de React. Solo cookies `__Host-` httpOnly gestionadas por el BFF.
- Nunca uses `dangerouslySetInnerHTML` ni renderices HTML del modelo.
- Nada sensible con prefijo `NEXT_PUBLIC_`.
- CSP con nonce y encabezados de seguridad en todas las respuestas.
- Métodos que cambian estado validan `Origin` en el BFF.
- Dependencias nuevas sin vulnerabilidades altas o críticas (`npm audit`).

## 7. Restricciones

- Prohibido versionar `.env*`, llaves, tokens o credenciales. Solo se versiona `.env.example` con nombres de variables y valores vacíos.
- El frontend no llama a Bedrock ni a DynamoDB directamente: todo pasa por el API del backend.
- No se calcula ningún precio ni total en el cliente; se muestran los que devuelve el API.
- Modo claro únicamente: no se agregan variantes `dark:` ni detección de tema del sistema.
- El contrato no se edita aquí. Si cambia, se copia desde el repo del backend y se registra en `memory.md`.
- No se agregan comentarios innecesarios en el código.
- No hacer `push --force` ni reescribir historia en `main`.

## 8. Comandos de referencia

```powershell
npm install
```

```powershell
npm run dev
```

```powershell
npm run lint
```

```powershell
npm run calidad
```

```powershell
npm run build
```

## 9. Repositorio hermano

Backend: https://github.com/Elrorro334/aws-hack-corte-limpio-back

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
