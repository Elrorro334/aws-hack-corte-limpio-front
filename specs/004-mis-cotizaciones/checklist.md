# Checklist 004: Mis cotizaciones (interfaz del gestor e historial por usuario)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido por el back (spec 004 del back, plan, sección 4).
- [x] Las tareas son atómicas y trazables.

## Criterios específicos de esta spec

- [x] El back 0.3.0 está desplegado y su smoke en verde antes de integrar este PR (run `49177433745` y `49178376829` en `aws-hack-corte-limpio-back`).
- [ ] Ningún script de `/cotizaciones` queda sin nonce en producción y no hay violaciones de CSP (smoke escrito en `tests/smoke/cotizaciones.spec.ts`; verificación en producción tras el despliegue).
- [x] Ningún enlace a `/api/auth/*` usa `Link` (verificado en T-010 y `Encabezado.test.tsx`).
- [x] Los route handlers nuevos responden `no-store` y no usan caché de Next.js (`listado.test.ts`, `archivo.test.ts`, `obtenerListaInicial.test.ts`, T-010).
- [x] Ningún parámetro inválido llega al back (`listado.test.ts` y `archivo.test.ts` con MSW `onUnhandledRequest: "error"`).
- [x] Cliente y descripción se ven como texto literal (`ListaCotizaciones.test.tsx` `CA_004_15`).
- [x] La primera página llega renderizada desde el servidor; ningún `useEffect` pide datos al montar (`cotizaciones.page.test.tsx`, `ListaCotizaciones.test.tsx` `CA_004_16`).
- [x] `loading.tsx`, `error.tsx` y `metadata` presentes en `/cotizaciones` (`cotizaciones.page.test.tsx`).
- [x] Revisión UI/UX: objetivos de 44 px, foco visible, contraste 4.5:1, sin emojis como íconos, `aria-live` en avisos, `prefers-reduced-motion` respetado, sin interactivos anidados (`ListaCotizaciones.test.tsx`, `ArchivoLista.test.tsx`, `Encabezado.test.tsx`).
- [x] Todo el front usa solo los tokens de la paleta del logo (`paleta.test.ts` en verde) y el isotipo está en el encabezado.
- [x] Props `Readonly<Props>`, `await searchParams` y `private, no-store` en route handlers nuevos.
- [ ] Prueba de punta a punta con dos cuentas reales en producción (T-013).
- [x] Validación manual acotada en producción por el dueño del proyecto (2026-12-14): historial con dos cuentas. No cierra el T-013 completo ni el smoke autenticado.

## Definition of Done (DoD)

- [ ] Todas las tareas de `tasks.md` están completas (pendientes T-011/T-012 en CI/producción y T-013 post-despliegue).
- [ ] Todos los criterios de aceptación se verificaron (pendientes CA-004-12/13/14 en producción tras el despliegue).
- [x] Lint, tipos y build sin errores y las pruebas pasan (`npm run lint`, `npm run typecheck`, `npm run build` con todas las rutas en `ƒ`, `186` pruebas en 25 archivos).
- [x] Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias (`99.52 %` líneas/sentencias, `100 %` funciones, `98.04 %` ramas en `npm run test:cobertura`).
- [ ] Puntaje de mutación ≥ 90 % (gate completo corre en CI Linux del PR).
- [ ] Pruebas de integración y de smoke escritas y en verde (integración MSW en verde; smoke `tests/smoke/cotizaciones.spec.ts` listo para correr tras el despliegue).
- [x] Matriz OWASP del plan cubierta y sin vulnerabilidades altas o críticas en escaneos de dependencias, secretos y SAST.
- [x] No hay secretos en el diff.
- [x] `specs/requirements.md` y `memory.md` actualizados.
- [ ] Commits pequeños con Conventional Commits en una rama `tipo/NNN-descripcion`, integrada a `main` por PR con CI en verde.

## Evidencia

| Criterio | Evidencia (enlace, comando, captura) |
|----------|--------------------------------------|
| CA-004-01 | `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_01_y_CA_004_16_RenderizaTarjetasInicialesSinPedirDatosAlMontar`) y `src/modules/cotizaciones/domain/domain.test.ts`. |
| CA-004-02 | `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_02_CargarMasPagina45TarjetasDeduplicaYDesapareceAlFinal`). |
| CA-004-03 | `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_03_VistasMuestranEnlacesYMarcaAriaCurrent`) y `src/app/cotizaciones/cotizaciones.page.test.tsx`. |
| CA-004-04 | `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_04_EstadoVacioEnActivasYArchivadas`). |
| CA-004-05 | `src/modules/cotizaciones/ui/ArchivoLista.test.tsx` (`CA_004_05_ArchivarSinDialogoMueveFocoAnunciaYDeshacerRestauraEnSuLugar`, `AvisoDeshacer_DesapareceExactamenteALos8SegundosConTemporizadorFalso`, `Archivar_DeshabilitaYMarcaAriaBusyMientrasCarga`). |
| CA-004-06 | `src/modules/cotizaciones/ui/VistaCotizacion.test.tsx` (`CA_004_06_CotizacionArchivadaMuestraAvisoBloqueaEdicionYRestaurarLaVuelveEditable` y `CA_004_06_CotizacionSinCampoArchivadaSigueEditable`). |
| CA-004-07 | `src/shared/ui/Encabezado.test.tsx` (`CA_004_07_y_CA_004_18_RenderizaMarcaIsotipoNavegacionYAriaCurrentEnCotizaciones`, `CA_004_07_MarcaAriaCurrentEnCotizarYDetalleDeCotizacion`). |
| CA-004-08 | `src/app/paginas.test.tsx` (`HomePage_RedirigeACotizaciones`) y `src/server/auth/auth.test.ts` (`sanitizarReturnTo`, `login_SanitizaOpenRedirectConTabEnCookiePkce`, `modoLocal_LoginRefreshLogoutYSesionCerrada`). |
| CA-004-09 | `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_09_Error500AlCargarMasConservaTarjetasYPermiteReintentar`). |
| CA-004-10 | `src/app/api/cotizaciones/listado.test.ts` (17 pruebas) y `src/app/api/cotizaciones/[id]/archivo/archivo.test.ts` (13 pruebas) con MSW en modo estricto (`onUnhandledRequest: "error"`). |
| CA-004-11 | `src/app/api/cotizaciones/listado.test.ts`, `src/app/api/cotizaciones/[id]/archivo/archivo.test.ts` y `tests/smoke/cotizaciones.spec.ts` (`Cache-Control: private, no-store`). |
| CA-004-12 | `next build` confirma todas las rutas de usuario en `ƒ (Dynamic)`; `src/app/paginas.test.tsx` verifica `connection()` en `RootLayout`; smoke Playwright en `tests/smoke/cotizaciones.spec.ts` (ejecución en producción pendiente de despliegue). |
| CA-004-13 | Smoke Playwright con `@axe-core/playwright`, viewport `mobile-360` y validación de objetivos de 44 px en `tests/smoke/cotizaciones.spec.ts` (ejecución en producción pendiente de despliegue). |
| CA-004-14 | `src/server/cotizaciones/obtenerListaInicial.test.ts` (`CA_004_14_SinSesionOConRefreshFallidoRedirigeASesionCerrada`). |
| CA-004-15 | `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_15_RenderizaClienteYDescripcionComoTextoLiteralSinHtml`). |
| CA-004-16 | `src/app/cotizaciones/cotizaciones.page.test.tsx` (5 pruebas: SSR, `loading.tsx`, `error.tsx`, `metadata`) y `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx` (`CA_004_01_y_CA_004_16_RenderizaTarjetasInicialesSinPedirDatosAlMontar`). |
| CA-004-17 | `src/shared/ui/paleta.test.ts` en verde (2/2): `globals.css` define los tokens exactos de la sección 5.3 sin `--color-acento`, cero hexadecimales fuera de `globals.css` y cero clases de paleta genérica de Tailwind en `src/`. |
| CA-004-18 | `src/shared/ui/Encabezado.tsx` usa `next/image` con `src="/isotipo-corte-limpio.png"`, `alt=""`, `width={40}`, `height={40}` y título "Corte Limpio" en `text-marca-marino` (verificado en `Encabezado.test.tsx` y smoke `cotizaciones.spec.ts`). |
| T-010 (grep) | Revisados los 50 archivos modificados/nuevos en `src/` (`git diff --name-only main..HEAD -- src/` con `Select-String -LiteralPath` sobre `dangerouslySetInnerHTML\|force-static\|generateStaticParams\|revalidate\|unstable_cache\|force-cache\|<Link[^>]*href=.*/api/auth`): `0` coincidencias; `src/middleware.ts` y `src/app/layout.tsx` sin cambios; enlaces `/api/auth/*` solo como `<a>`. |
