# Checklist 008: Cotización conversacional con imágenes y dictado por voz (interfaz)

## Definition of Ready (DoR)

- [x] La spec tiene contexto, alcance y requisitos EARS con IDs únicos.
- [x] Cada requisito tiene al menos un criterio de aceptación.
- [x] El plan tiene Constitution Check sin incumplimientos abiertos.
- [x] El contrato está definido en el back (plan 008 del back, sección 4).
- [x] Las tareas son atómicas y trazables.
- [ ] La spec 008 del back está desplegada (requisito para integrar).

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

| Medición | Resultado | Fecha |
|----------|-----------|-------|
| Dictado en Chrome Android | Pendiente | — |
| Dictado en Safari iOS | Pendiente | — |
| Preparación de imagen en teléfono de gama media (ms) | Pendiente | — |
