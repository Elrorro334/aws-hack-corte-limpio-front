# Checklist 001: Copiloto de cotización (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check; la excepción de P5 está registrada en ADR-0001.
- [x] La copia del contrato `contracts/openapi.yaml` está sincronizada con el backend (v0.2.0).
- [x] Las tareas son atómicas y trazables.
- [ ] URL del API desplegado disponible (o respuestas de ejemplo preparadas).

## Criterios específicos de esta spec

- [ ] `npm run lint` pasa con las reglas de `eslint-plugin-boundaries`.
- [ ] Solo `infrastructure` usa `fetch` y los tipos generados del contrato.
- [ ] No hay variantes `dark:` ni detección de tema.
- [ ] El cliente no calcula precios ni totales.
- [ ] Ninguna URL del API está fija en el código y nada sensible usa `NEXT_PUBLIC_`.
- [ ] Ningún token es accesible desde JavaScript del navegador.
- [ ] Solo `src/server` habla con el backend.
- [ ] Los tipos se generan desde el contrato vigente.
- [ ] El dominio de Amplify está en `CORS_ORIGINS` del backend.

## Definition of Done (DoD)

- [ ] Todas las tareas de `tasks.md` están completas.
- [ ] CA-001-01 a CA-001-21 verificados.
- [ ] `npm run build` y `npm run lint` sin errores.
- [ ] Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias.
- [ ] Puntaje de mutación ≥ 90 % (StrykerJS).
- [ ] Pruebas de integración (MSW) y de smoke (Playwright) en verde.
- [ ] Matriz OWASP del plan verificada; `npm audit` sin altas ni críticas; sin hallazgos de secretos ni SAST.
- [ ] No hay secretos en el diff.
- [ ] `specs/requirements.md` y `memory.md` actualizados.
- [ ] Commits pequeños con Conventional Commits.

## Evidencia

| Criterio | Evidencia |
|----------|-----------|
| CA-001-01 | |
| CA-001-02 | |
| CA-001-03 | |
| CA-001-04 | |
| CA-001-05 | |
| CA-001-06 | |
| CA-001-07 | |
| CA-001-08 | |
| CA-001-09 | |
| CA-001-10 | |
| CA-001-11 | |
| CA-001-12 | |
| CA-001-13 | |
| CA-001-14 | |
| CA-001-15 | |
| CA-001-16 | |
| CA-001-17 | |
| CA-001-18 | |
| CA-001-19 | |
| CA-001-20 | |
| CA-001-21 | |
| Cobertura | |
| Puntaje de mutación | |
