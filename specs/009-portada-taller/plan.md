# Plan 009: Portada para el taller

- Poner la portada en `src/app/page.tsx`, fuera de los layouts privados y de enlaces compartidos; UI en `modules/portada`.
- Usar ilustraciones locales, sin solicitudes a terceros, y una página sin estado ni servicios externos. Mantener el render con nonce del layout raíz.
- Reusar la marca y las rutas `/cotizar` y `/cotizaciones`; estas conservan la protección existente. Sin promesas de tiempos, testimonios, datos de clientes o datos de muestra presentados como reales.
- P6/P9: spec previa y sin cambios de contrato. P11/P12: módulo de presentación, pruebas y smoke. P13/P14/P15: sin cambios de autenticación, almacenamiento o despliegue.

## OWASP

No se introducen entradas, persistencia, sesiones ni dependencias (A01/A03/A04/A05/A07/A08). Se conservan CSP y encabezados del layout (A02), no se registran datos ni se hacen llamadas desde la portada (A06/A09/A10).
