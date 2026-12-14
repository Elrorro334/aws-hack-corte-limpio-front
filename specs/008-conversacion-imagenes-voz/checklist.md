# Checklist 008: Cotización conversacional con imágenes y dictado por voz (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido en el back (plan 008 del back, sección 4).
- [x] Las tareas son atómicas y trazables.
- [x] La spec 008 del back está desplegada; [despliegue y smoke del backend](https://github.com/Elrorro334/aws-hack-corte-limpio-back/actions/runs/49360732539).

## Criterios específicos de esta spec

- [x] El navegador nunca habla con S3; `connect-src` sin cambios.
- [x] Imágenes reconvertidas a JPEG ≤ 1568 px, ≤ 1.5 MB y sin EXIF.
- [x] El dictado nunca envía solo y muestra el aviso de privacidad.
- [x] Micrófono permitido solo en rutas de cotización.
- [x] Reintento con la misma `Idempotency-Key`.
- [x] Nada de texto, imágenes ni transcripciones en almacenamiento del navegador.
- [x] "Deshacer cambios" restaura con el `PUT` existente.

## Definition of Done (DoD)

- [ ] Todas las tareas de `tasks.md` están completas.
- [ ] Todos los criterios de aceptación se verificaron.
- [x] `tsc`, ESLint y pruebas en verde.
- [x] Cobertura ≥ 90 % de líneas y ≥ 90 % de ramas.
- [ ] Puntaje de mutación ≥ 90 %.
- [ ] Playwright y smoke en verde.

## Evidencia

Validación manual acotada en producción por el dueño del proyecto (2026-12-14): imágenes en la conversación. No acredita el smoke autenticado ni la verificación en dispositivos reales de T-014.

- La base conversacional se desplegó con el [PR #22](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49312170168). El [PR #27](https://github.com/Elrorro334/aws-hack-corte-limpio-front/pull/27) agregó la copia exacta de OpenAPI 0.8.0 y las pruebas de regresión de los plazos para imágenes (494 pruebas; mutación local focalizada de 93,31 %). Ninguna de estas evidencias sustituye la prueba en teléfonos reales.

| Medición | Resultado | Fecha |
|----------|-----------|-------|
| Dictado en Chrome Android | Pendiente | — |
| Dictado en Safari iOS | Pendiente | — |
| Preparación de imagen en teléfono de gama media (ms) | Pendiente | — |
