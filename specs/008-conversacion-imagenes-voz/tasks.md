# Tareas 008: Cotización conversacional con imágenes y dictado por voz (interfaz)

- **Spec:** [spec.md](spec.md) · **Plan:** [plan.md](plan.md)

Reglas: una tarea es atómica (cabe en un commit), referencia al menos un requisito y define su verificación. TDD en cada tarea: primero la prueba que falla, luego el código mínimo y al final el refactor.

Rama: `feature/008-conversacion-imagenes-voz` desde `main`. Solo `main` despliega. Ningún commit lleva coautoría ni menciones a herramientas de IA. **El PR se integra solo después del despliegue en verde del back 008.**

| ID | Tarea | Requisitos | Verificación | Estado |
|----|-------|------------|--------------|--------|
| T-001 | Copiar el contrato del back con la 008 y regenerar `tipos.ts`. | P9 | `diff` contra el back solo en la línea de descripción; `tsc` en verde. | ☐ (espera back 008) |
| T-002 | Dominio: `limitesImagen`, `dimensionesObjetivo`, `firmaImagen`, `textoChips`, `mensajeErrorDictado`, `fasesProgreso`. | FR-008-02, 03, 11, 12, 26 | Pruebas: 4032 × 3024 → 1568 × 1176; 800 × 600 sin ampliar; firmas de cada formato y de texto; cada código de error; fases a 0, 3 y 8 s. | ☑ |
| T-003 | Encabezados: `Permissions-Policy` por ruta e `img-src` con `blob:`. | NFR-008-06 | Pruebas: CA-008-10. | ☑ |
| T-004 | BFF de cargas con validación de bytes y subida a S3. | NFR-008-01 a 03 | Pruebas con MSW para el back y para S3: CA-008-02 (BFF); orden de `campos`; 204 → `{ id }`; 403 → error; tiempo máximo. | ☑ |
| T-005 | BFF de mensajes. | NFR-008-04 | Pruebas: sin `Idempotency-Key` → 400; cuerpo vacío, 4 imágenes o 8 KB + 1 → 400 sin llamar al back; 29 s. | ☑ |
| T-006 | `PreparadorImagenCanvas` y `HttpCargasGateway`. | FR-008-03 a 05, NFR-008-07 | Pruebas de canvas, orientación y reintentos de calidad; `HttpCargasGateway` con MSW. | ☑ |
| T-007 | `ReconocedorVozNavegador`, puerto y `useDictado` con aviso. | FR-008-21 a 26, NFR-008-10 | Pruebas con el doble del puerto: CA-008-08. | ☑ |
| T-008 | `Compositor` con miniaturas, estados, teclado y dictado. | FR-008-01, 02, 04 a 08, NFR-008-08 | Testing Library: Enter y Shift+Enter, envío habilitado, quitar y reintentar, liberación de `blob:`. | ☑ |
| T-009 | `/cotizar` con compositor y borrador solo con imágenes. | FR-008-09 | Prueba: CA-008-03. | ☑ |
| T-010 | `PanelConversacion`, burbujas, indicador, chips, resaltado y contador. | FR-008-10 a 13, 15, 16, NFR-008-09 | Pruebas: CA-008-04 y CA-008-06; reducción de movimiento; desplazamiento condicionado. | ☑ |
| T-011 | `enviarMensaje` con idempotencia y errores; `deshacerTurno`. | FR-008-14, 17 a 20, NFR-008-11 | Pruebas: CA-008-05 y CA-008-07. | ☑ |
| T-012 | Privacidad del almacenamiento del navegador. | NFR-008-05 | Verificación CA-008-09 (`localStorage` solo con `cl.avisoDictado`, `sessionStorage` vacío). | ☑ |
| T-013 | Calidad (cobertura, StrykerJS de lo cambiado), Playwright a 375 y 1280 px, PR y despliegue. | CA-008-11, NFR-T | CI y despliegue en verde. | ☐ |
| T-014 | Punta a punta en Chrome Android y Safari iOS reales: dictado, foto desde cámara y galería, conversación de 5 turnos y deshacer. | CA-008-01 a 12 | Evidencia redactada en `checklist.md`, sin fotos personales. | ☐ |
| T-015 | `specs/requirements.md` y `memory.md`. | Todos | Estados según evidencia. | ☑ |
