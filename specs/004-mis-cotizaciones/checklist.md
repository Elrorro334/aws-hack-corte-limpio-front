# Checklist 004: Mis cotizaciones (interfaz del gestor e historial por usuario)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido por el back (spec 004 del back, plan, sección 4).
- [x] Las tareas son atómicas y trazables.

## Criterios específicos de esta spec

- [ ] El back 0.3.0 está desplegado y su smoke en verde antes de integrar este PR.
- [ ] Ningún script de `/cotizaciones` queda sin nonce en producción y no hay violaciones de CSP.
- [ ] Ningún enlace a `/api/auth/*` usa `Link`.
- [ ] Los route handlers nuevos responden `no-store` y no usan caché de Next.js.
- [ ] Ningún parámetro inválido llega al back.
- [ ] Cliente y descripción se ven como texto literal.
- [ ] La primera página llega renderizada desde el servidor; ningún `useEffect` pide datos al montar.
- [ ] `loading.tsx`, `error.tsx` y `metadata` presentes en `/cotizaciones`.
- [ ] Revisión UI/UX: objetivos de 44 px, foco visible, contraste 4.5:1, sin emojis como íconos, `aria-live` en avisos, `prefers-reduced-motion` respetado, sin interactivos anidados.
- [x] Todo el front usa solo los tokens de la paleta del logo (`paleta.test.ts` en verde) y el isotipo está en el encabezado.
- [ ] Props `Readonly<Props>`, `await searchParams` y `private, no-store` en route handlers nuevos.
- [ ] Prueba de punta a punta con dos cuentas reales en producción (T-013).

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
| CA-004-01 | |
| CA-004-02 | |
| CA-004-03 | |
| CA-004-04 | |
| CA-004-05 | |
| CA-004-06 | |
| CA-004-07 | |
| CA-004-08 | |
| CA-004-09 | |
| CA-004-10 | |
| CA-004-11 | |
| CA-004-12 | |
| CA-004-13 | |
| CA-004-14 | |
| CA-004-15 | |
| CA-004-16 | |
| CA-004-17 | `src/shared/ui/paleta.test.ts` en verde (2/2): `globals.css` define los tokens exactos de la sección 5.3 sin `--color-acento`, cero hexadecimales fuera de `globals.css` y cero clases de paleta genérica de Tailwind en `src/`. |
| CA-004-18 | `src/shared/ui/Encabezado.tsx` usa `next/image` con `src="/isotipo-corte-limpio.png"`, `alt=""`, `width={40}`, `height={40}` y título "Corte Limpio" en `text-marca-marino` (verificado en `Encabezado.test.tsx`). |
| T-010 (grep) | Revisados los 50 archivos modificados/nuevos en `src/` (`git diff --name-only main..HEAD -- src/` con `Select-String -LiteralPath` sobre `dangerouslySetInnerHTML\|force-static\|generateStaticParams\|revalidate\|unstable_cache\|force-cache\|<Link[^>]*href=.*/api/auth`): `0` coincidencias; `src/middleware.ts` y `src/app/layout.tsx` sin cambios; enlaces `/api/auth/*` solo como `<a>`. |
