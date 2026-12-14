# Checklist 005: Búsqueda, filtros y resumen de cotizaciones (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido por el back (spec 005 del back, plan, sección 4).
- [x] Las tareas son atómicas y trazables.
- [x] La spec 004 del front está integrada (requisito para iniciar).

## Criterios específicos de esta spec

- [x] El back 0.4.0 está desplegado y su smoke en verde antes de integrar este PR.
- [x] El texto buscado no aparece en la URL, el almacenamiento del navegador ni los logs.
- [x] El resumen y la primera página llegan renderizados desde el servidor.
- [x] Ninguna respuesta vieja sobrescribe una búsqueda nueva.
- [ ] Nonce en todos los scripts y cero violaciones de CSP con filtros en la URL.
- [x] Solo tokens de la paleta de marca (`paleta.test.ts`).
- [ ] Prueba de punta a punta con dos cuentas reales en producción (T-012).

## Definition of Done (DoD)

- [ ] Todas las tareas de `tasks.md` están completas.
- [ ] Todos los criterios de aceptación se verificaron.
- [x] Lint, tipos y build sin errores y las pruebas pasan.
- [x] Cobertura ≥ 90 % de líneas, ramas, funciones y sentencias.
- [ ] Puntaje de mutación ≥ 90 %.
- [ ] Pruebas de integración y de smoke escritas y en verde.
- [ ] Matriz OWASP del plan cubierta y sin vulnerabilidades altas o críticas en escaneos de dependencias, secretos y SAST.
- [x] No hay secretos en el diff.
- [x] `specs/requirements.md` y `memory.md` actualizados.
- [ ] Commits pequeños con Conventional Commits en una rama `tipo/NNN-descripcion`, integrada a `main` por PR con CI en verde.

## Evidencia

Validación manual acotada en producción por el dueño del proyecto (2026-12-14): búsqueda y resumen. No acredita el E2E completo con dos cuentas ni el smoke autenticado.

| Criterio | Evidencia (enlace, comando, captura) |
|----------|--------------------------------------|
| CA-005-01 | `src/modules/cotizaciones/ui/ResumenCotizaciones.test.tsx` (`CA_005_01_MuestraTresTarjetasConTotalesYMesEnEspanol`) y `src/app/cotizaciones/cotizaciones.page.test.tsx`. |
| CA-005-02 | `src/modules/cotizaciones/ui/ResumenCotizaciones.test.tsx` (`CA_005_02_MuestraConteoParcialYPrefijoMasDeCuandoCompletoEsFalse`) y `src/modules/cotizaciones/domain/filtros.test.ts`. |
| CA-005-03 | `src/modules/cotizaciones/ui/ResumenCotizaciones.test.tsx` (`CA_005_03_TarjetasSonBotonesAccesiblesYDisparanFiltros`) y `src/modules/cotizaciones/ui/ListaCotizaciones.test.tsx`. |
| CA-005-04 | `src/modules/cotizaciones/ui/BusquedaFiltros.test.tsx` (`CA_005_04_Debounce400msEnviaPostSinPonerTextoEnUrlYEnterEnviaDeInmediato`). |
| CA-005-05 | `src/modules/cotizaciones/ui/BusquedaFiltros.test.tsx` (`CA_005_05_EstadoSinResultadosYChipsFiltrosPermitenQuitarYLimpiarTodo`) y `ListaCotizaciones.test.tsx`. |
| CA-005-06 | `src/modules/cotizaciones/ui/BusquedaFiltros.test.tsx` (`CA_005_06_SeguirBuscandoAgregaSinDuplicadosCuandoRevisionCompletaEsFalse`) y `ListaCotizaciones.test.tsx`. |
| CA-005-07 | `src/modules/cotizaciones/ui/ArchivoLista.test.tsx` (`CA_005_07_ArchivarRefrescaElResumenYActualizaElContador`). |
| CA-005-08 | `src/app/cotizaciones/cotizaciones.page.test.tsx` (`CA_005_08_aplicaFiltrosDeUrlDesdeElServidorEIgnoraInvalidos`) y `src/server/cotizaciones/obtenerListaInicial.test.ts`. |
| CA-005-09 | `src/modules/cotizaciones/ui/BusquedaFiltros.test.tsx` (`CA_005_09_BarraFiltrosValidaRangoFechasLocalSinLlamarBffYManejaPanelMovil`) y `src/modules/cotizaciones/domain/filtros.test.ts`. |
| CA-005-10 | `src/app/api/cotizaciones/busquedas/busquedas.test.ts` (campo extra, `q` > 80, cuerpo > 2 KB, `Origin` ajeno → 400/403 sin llamar al backend, `private, no-store`, logger sin cuerpo). |
| CA-005-11 | `src/modules/cotizaciones/ui/BusquedaFiltros.test.tsx` (`CA_005_11_RespuestasDesordenadasDescartanLaBusquedaAnteriorYConservanLaUltima`) y `src/shared/infrastructure/http.test.ts`. |
| CA-005-12 | Prueba escrita en `tests/smoke/busqueda-filtros.spec.ts` (axe panel abierto y cerrado, 360 px sin desbordamiento); pendiente ejecución contra producción tras despliegue (T-010). |
| CA-005-13 | `src/shared/ui/paleta.test.ts` en verde junto con toda la suite (`237/237` pruebas, `99.60 %` líneas/sentencias, `100 %` funciones, `96.86 %` ramas). |
| CA-005-14 | Esqueleto con alto reservado en `src/app/cotizaciones/loading.tsx` y medición CLS < 0.1 escrita en `tests/smoke/busqueda-filtros.spec.ts`; pendiente ejecución contra producción tras despliegue (T-010). |
| T-009 (grep) | Revisados los archivos modificados/nuevos en `src/` (`git diff --name-only main..HEAD -- src/` con `Select-String -LiteralPath` sobre `dangerouslySetInnerHTML\|force-static\|generateStaticParams\|revalidate\|unstable_cache\|force-cache\|localStorage\|sessionStorage\|<Link[^>]*href=.*/api/auth`): `0` coincidencias; `src/middleware.ts` y `src/app/layout.tsx` sin cambios; `paleta.test.ts` en verde. |
