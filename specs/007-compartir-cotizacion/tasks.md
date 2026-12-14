# Tareas 007: Compartir por WhatsApp, vista pública y PDF membretado (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Reglas: una tarea es atómica (cabe en un commit), referencia al menos un requisito y define su verificación. TDD en cada tarea: primero la prueba que falla, luego el código mínimo y al final el refactor.

Rama: `feature/007-compartir-cotizacion` desde `main`. Solo `main` despliega. Ningún commit lleva coautoría ni menciones a herramientas de IA. **El PR se integra solo después del despliegue en verde del back 007.**

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Copiar el contrato del back con la 007 y regenerar `tipos.ts`. | P9 | Copia idéntica del contrato acumulado 0.8.0 y `tsc` en verde. | ☑ PR #27 |
| T-002 | Mover las rutas a `(app)`, crear `(publico)` y dejar el layout raíz mínimo. | NFR-007-11 | Todas las pruebas de páginas existentes en verde; CA-007-16 con Playwright. | ☑ |
| T-003 | Dominio de compartir: `pendientesLocales`, `armarMensaje`, `asegurarEnlace`, `urlWhatsapp`, `normalizarTelefono`, `validarPlantilla`, `textoVigencia`. | FR-007-02, 05, 08 a 10 | Pruebas: orden de pendientes, marcadores repetidos, texto con `{` sueltos, emoji y acentos codificados, número con espacios, `+52`, 9 y 11 dígitos. | ☑ |
| T-004 | Dominio y gateway de perfil; página `/perfil` con `volver` seguro. | FR-007-01 a 03 | Pruebas: CA-007-01 y CA-007-02. | ☑ |
| T-005 | BFF de perfil, cliente y compartido. | NFR-007-01, 02 | Pruebas: `Origin` ajeno 403; cuerpo inválido 400 sin llamar al back; el logger no recibe tokens ni cuerpos. | ☑ |
| T-006 | `CampoCliente`, `BotonCompartir` y `PanelPendientes`. | FR-007-04 a 06 | Pruebas: CA-007-03; `aria-disabled` con foco. | ☑ |
| T-007 | `DialogoCompartir`: preparación del enlace, mensaje, WhatsApp, copiar, compartir nativo, estado, revocar y enlace nuevo. | FR-007-07 a 13, NFR-007-02, 09 | Pruebas: CA-007-04 a 07; `window.open` llamado de forma síncrona en el clic; axe en el diálogo. | ☑ |
| T-008 | `InsigniaCompartida` y `AvisoDesactualizado`. | FR-007-14 | Prueba: CA-007-08. | ☑ |
| T-009 | `obtenerCotizacionPublica`, middleware de `/c/*` y `limiteIp`. | NFR-007-03, 04, 06 | Pruebas: token inválido sin llamar al back; encabezados; CA-007-13. | ☑ |
| T-010 | Página pública, `not-found` y metadatos genéricos. | FR-007-15 a 18, NFR-007-05, 08, 10 | Pruebas: CA-007-09, CA-007-10, CA-007-14 (página). | ☑ |
| T-011 | Fuentes Inter con licencia, `DocumentoCotizacion` y `generarPdf`. | FR-007-20 a 22, NFR-007-08 | Pruebas con `pdf-parse`: CA-007-11 y CA-007-14 (PDF); 50 partidas con encabezado y numeración (CA-007-12). | ☑ |
| T-012 | Route handler `/c/[token]/pdf` con encabezados y manejo de errores. | FR-007-19, NFR-007-04, 07 | Pruebas: `Content-Type`, `Content-Disposition`, `no-store`, 404 uniforme, 503 controlado; tiempo con 50 partidas. | ☑ |
| T-013 | `npm audit`, cobertura, StrykerJS de lo cambiado y Playwright sin sesión. | NFR-T | CI en verde; sin vulnerabilidades altas ni críticas. | ☑ |
| T-014 | Verificar el empaquetado de `@react-pdf/renderer` en Amplify (build de producción y descarga real tras el despliegue). | NFR-007-07 | PDF descargado desde producción; tiempo de generación registrado en `checklist.md`. | ☐ |
| T-015 | PR y despliegue. | P15 | Despliegue en verde. | ☑ PR #21; funcionalidad incluida en el [despliegue del PR #26](https://github.com/Elrorro334/aws-hack-corte-limpio-front/actions/runs/49382324062). |
| T-016 | Punta a punta en Android y iPhone reales: compartir por WhatsApp, abrir el enlace, descargar el PDF, revocar. | CA-007-01 a 17 | Evidencia redactada en `checklist.md` (sin tokens ni datos reales). | ☐ |
| T-017 | `specs/requirements.md` y `memory.md`. | Todos | Estados según evidencia. | ☑ |
