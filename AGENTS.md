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
| Conexión al API | `NEXT_PUBLIC_API_BASE_URL` |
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
```

- `domain` no importa React, Next.js ni HTTP.
- `application` importa solo `domain` y `shared/core`.
- `infrastructure` implementa los puertos de `application`; es el único lugar con `fetch` y con los tipos generados del contrato.
- `ui` usa casos de uso a través del `index.ts` del módulo, nunca `infrastructure`.
- `app/` no contiene lógica: compone la UI de los módulos.
- Un módulo nuevo es una carpeta nueva en `src/modules/`. Los módulos se comunican solo por su `index.ts`.
- `npm run lint` (con `eslint-plugin-boundaries`) debe pasar siempre.

## 5. Restricciones

- Prohibido versionar `.env*`, llaves, tokens o credenciales. Solo se versiona `.env.example` con nombres de variables y valores vacíos o de ejemplo local.
- El frontend no llama a Bedrock ni a DynamoDB directamente: todo pasa por el API del backend.
- No se calcula ningún precio ni total en el cliente; se muestran los que devuelve el API.
- Modo claro únicamente: no se agregan variantes `dark:` ni detección de tema del sistema.
- El contrato no se edita aquí. Si cambia, se copia desde el repo del backend y se registra en `memory.md`.
- No se agregan comentarios innecesarios en el código.
- No hacer `push --force` ni reescribir historia en `main`.

## 6. Comandos de referencia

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
npm run build
```

## 7. Repositorio hermano

Backend: https://github.com/Elrorro334/aws-hack-corte-limpio-back
