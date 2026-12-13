# ADR-0005: Flujo de ramas y despliegue solo desde `main`

- **Estado:** Aceptado
- **Fecha:** 2026-12-12
- **Modifica la constitución:** sí, agrega P15 (compartido con el backend, ver su ADR-0006).

## Decisión

- Ramas cortas `tipo/NNN-descripcion-corta` desde `main`; tipos `feature`, `fix`, `chore`, `docs`, `refactor`, `test`.
- `main` protegida en GitHub: PR obligatorio, checks obligatorios (`npm run lint`, tipos, `npm run calidad`, `npm audit`, gitleaks, CodeQL), historia lineal, sin force push ni borrado.
- Integración con rebase para conservar commits pequeños.
- Amplify Hosting conectado **solo a la rama `main`**, con detección automática de ramas y vistas previas de PR desactivadas. Cada integración a `main` construye, despliega y después corre las pruebas de smoke con Playwright.
- Las demás ramas solo construyen y prueban en CI; nunca despliegan.

## Consecuencias

- Positivas: producción solo cambia con código revisado y probado.
- Negativas: sin URL de vista previa por rama; se compensa con pruebas de integración con MSW.
- Acciones: configurar Amplify sin auto-detección de ramas, la protección de `main` y el pipeline de CI.
