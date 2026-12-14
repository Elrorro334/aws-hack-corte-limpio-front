# Checklist 005: Búsqueda, filtros y resumen de cotizaciones (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido por el back (spec 005 del back, plan, sección 4).
- [x] Las tareas son atómicas y trazables.
- [ ] La spec 004 del front está integrada (requisito para iniciar).

## Criterios específicos de esta spec

- [ ] El back 0.4.0 está desplegado y su smoke en verde antes de integrar este PR.
- [ ] El texto buscado no aparece en la URL, el almacenamiento del navegador ni los logs.
- [ ] El resumen y la primera página llegan renderizados desde el servidor.
- [ ] Ninguna respuesta vieja sobrescribe una búsqueda nueva.
- [ ] Nonce en todos los scripts y cero violaciones de CSP con filtros en la URL.
- [ ] Solo tokens de la paleta de marca (`paleta.test.ts`).
- [ ] Prueba de punta a punta con dos cuentas reales en producción (T-012).

## Definition of Done (DoD)

- [ ] Todas las tareas de `tasks.md` están completas.
- [ ] Todos los criterios de aceptación se verificaron.
- [ ] Lint, tipos y build sin errores y las pruebas pasan.
- [ ] Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias.
- [ ] Puntaje de mutación ≥ 90 %.
- [ ] Pruebas de integración y de smoke escritas y en verde.
- [ ] Matriz OWASP del plan cubierta y sin vulnerabilidades altas o críticas en escaneos de dependencias, secretos y SAST.
- [ ] No hay secretos en el diff.
- [ ] `specs/requirements.md` y `memory.md` actualizados.
- [ ] Commits pequeños con Conventional Commits en una rama `tipo/NNN-descripcion`, integrada a `main` por PR con CI en verde.

## Evidencia

| Criterio | Evidencia (enlace, comando, captura) |
|----------|--------------------------------------|
| CA-005-01 | |
| CA-005-02 | |
| CA-005-03 | |
| CA-005-04 | |
| CA-005-05 | |
| CA-005-06 | |
| CA-005-07 | |
| CA-005-08 | |
| CA-005-09 | |
| CA-005-10 | |
| CA-005-11 | |
| CA-005-12 | |
| CA-005-13 | |
| CA-005-14 | |
| T-009 (grep) | Revisados los 40 archivos modificados/nuevos en `src/` (`git diff --name-only main..HEAD -- src/` con `Select-String -LiteralPath` sobre `dangerouslySetInnerHTML\|force-static\|generateStaticParams\|revalidate\|unstable_cache\|force-cache\|localStorage\|sessionStorage\|<Link[^>]*href=.*/api/auth`): `0` coincidencias; `src/middleware.ts` y `src/app/layout.tsx` sin cambios; `paleta.test.ts` en verde. |
