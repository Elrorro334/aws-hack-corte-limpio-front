# ADR-0004: Estrategia de pruebas y umbrales de calidad (frontend)

- **Estado:** Aceptado
- **Fecha:** 2026-12-12
- **Modifica la constitución:** sí, P12 compartido con el backend.

## Decisión

### Tipos de prueba

| Tipo | Alcance | Herramientas |
|------|---------|--------------|
| Unitarias | `domain`, `application` y `shared/core`; componentes de `ui` y hooks aislados. | Vitest, Testing Library |
| Integración | `infrastructure` y BFF (`src/server`, route handlers) con el backend simulado por MSW según el contrato; flujos de página completos con gateways reales contra MSW. | Vitest, MSW, Testing Library |
| Mutación | Todo `src/` salvo código generado. | StrykerJS con el runner de Vitest |
| Smoke | Rutas críticas contra el entorno desplegado (`SMOKE_BASE_URL`): carga de `/cotizar`, redirección a inicio de sesión, encabezados de seguridad, salud del BFF. | Playwright |
| Accesibilidad | Páginas principales. | axe con Playwright |

### Umbrales

| Métrica | Mínimo | Configuración |
|---------|--------|---------------|
| Cobertura de líneas, ramas, funciones y sentencias | 90 % | `vitest.config.ts` con `coverage.thresholds` (proveedor v8). |
| Puntaje de mutación | 90 % | `stryker.config.json` con `thresholds.break: 90`. |
| Smoke | 100 % en verde | Después de cada despliegue de Amplify. |

Exclusiones permitidas: solo `src/shared/infrastructure/api/tipos.ts` (generado) y archivos de configuración. Cualquier otra exclusión requiere ADR.

### Scripts previstos

| Script | Uso |
|--------|-----|
| `npm test` | Unitarias e integración. |
| `npm run test:cobertura` | Con umbral de 90 %. |
| `npm run test:mutacion` | StrykerJS con corte en 90 %. |
| `npm run test:smoke` | Playwright contra `SMOKE_BASE_URL`. |
| `npm run calidad` | Lint, tipos, cobertura y mutación en orden. |

## Consecuencias

- Positivas: misma vara de calidad que el backend; el contrato se valida en pruebas con MSW.
- Negativas: StrykerJS al 90 % alarga la ejecución; se corre por módulo en desarrollo y completo antes de integrar.
- Acciones: T-003 configura Vitest, MSW, StrykerJS y Playwright con los umbrales; cada tarea de código incluye sus pruebas.
