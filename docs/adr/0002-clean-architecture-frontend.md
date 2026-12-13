# ADR-0002: Clean Architecture en el frontend

- **Estado:** Aceptado
- **Fecha:** 2026-12-12
- **Modifica la constitución:** sí, agrega el principio P11 (compartido con el backend).

## Contexto

El frontend crecerá con módulos nuevos (historial, catálogo, PDF, inicio de sesión). Si los componentes de React llaman a `fetch` directamente y mezclan formato, validación y estado, cada cambio del API o de la UI se propaga a todo el código. Se necesita una estructura que escale por módulo y aísle el API, igual que el backend (ADR-0002 del backend).

## Decisión

Clean Architecture por módulo dentro de `src/`, con la regla de dependencia hacia adentro.

```
app (rutas Next.js) ──► modules/*/ui ──► modules/*/application ──► modules/*/domain
                                                  ▲
                              modules/*/infrastructure
```

| Capa | Ubicación | Responsabilidad | Puede importar | Prohibido |
|------|-----------|-----------------|----------------|-----------|
| Rutas | `src/app/` | Páginas y layouts de Next.js. Solo componen la UI del módulo y leen parámetros de ruta. | `modules/*/ui`, `shared/ui`, composición | `fetch`, infraestructura directa, reglas de negocio |
| UI | `src/modules/<modulo>/ui/` | Componentes y hooks de React del módulo. | `application`, `domain` del mismo módulo, `shared/ui` | `infrastructure`, `fetch` |
| Application | `src/modules/<modulo>/application/` | Casos de uso (`generarBorrador`, `obtenerCotizacion`, `actualizarPartidas`) y puertos (`CotizacionesGateway`). | `domain`, `shared/core` | React, Next.js, `fetch`, `infrastructure` |
| Domain | `src/modules/<modulo>/domain/` | Tipos del dominio en la vista (`Cotizacion`, `Partida`, `EstadoPartida`), validaciones puras (longitud de descripción), formato de medidas y moneda. | `shared/core` | React, Next.js, HTTP |
| Infrastructure | `src/modules/<modulo>/infrastructure/` | `HttpCotizacionesGateway` con `fetch`, timeout y traducción del esquema `Error`; mapeo de DTOs generados a dominio. | `application`, `domain`, `shared/infrastructure` | `ui`, rutas |
| Shared | `src/shared/` | `core` (`Result`, errores), `infrastructure` (cliente HTTP base, configuración de entorno, tipos generados del contrato), `ui` (componentes base de Tailwind). | Según su subcarpeta | Lógica de un módulo concreto |
| Composición | `src/modules/<modulo>/index.ts` | Crea los casos de uso con su gateway concreto y expone solo lo público del módulo. | Todas las capas del módulo | Ser importado por `domain` o `application` |

### Estructura inicial

```
src/
  app/
    layout.tsx
    cotizar/page.tsx
    cotizaciones/[id]/page.tsx
    cotizaciones/[id]/not-found.tsx
  modules/
    cotizaciones/
      domain/
      application/
      infrastructure/
      ui/
      index.ts
  shared/
    core/
    infrastructure/
      api/tipos.ts        generado desde specs/.../contracts/openapi.yaml
      config.ts           lectura validada de variables públicas (ADR-0003 movió la URL del API al servidor)
    ui/
```

### Convenciones

- Los tipos generados del contrato solo se importan en `infrastructure`; las demás capas usan tipos de `domain`. Un cambio en el API se absorbe en el mapeador.
- Los casos de uso devuelven `Result<T>`; la UI decide cómo mostrar cada código de error.
- Un módulo nuevo es una carpeta nueva en `src/modules/` con las mismas capas. Los módulos no se importan entre sí salvo por su `index.ts`.
- Sin estado global en el MVP: el estado vive en hooks del módulo.

### Cumplimiento automático

`eslint-plugin-boundaries` define los tipos de elemento (`app`, `ui`, `application`, `domain`, `infrastructure`, `shared`) y bloquea importaciones que violan la tabla anterior. `npm run lint` falla si se rompe la regla.

### Escalabilidad

- Cambiar `fetch` por otro cliente, agregar caché o autenticación afecta solo a `infrastructure`.
- Probar casos de uso sin navegador ni red, con gateways falsos.
- Agregar módulos sin tocar los existentes.

## Alternativas consideradas

- **Estructura por tipo (`components/`, `hooks/`, `lib/`):** simple al inicio, pero mezcla módulos y no permite verificar dependencias.
- **Feature-Sliced Design completo:** más capas (`entities`, `features`, `widgets`, `pages`) de las que el MVP necesita.
- **Llamar al API desde Server Components:** posible, pero acopla rutas a infraestructura; se puede adoptar después dentro de `infrastructure` sin cambiar la regla.

## Consecuencias

- Positivas: UI desacoplada del API, módulos independientes, pruebas rápidas de lógica.
- Negativas: algo más de archivos y mapeo para un MVP pequeño.
- Acciones: plan y tareas de la spec 001 reorganizados por capas; `AGENTS.md` incorpora la regla; T-001 crea la app ya con esta estructura y la regla de lint.
