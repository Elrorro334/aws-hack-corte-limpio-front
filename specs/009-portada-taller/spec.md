# Spec 009: Portada para el taller

- **Estado:** Aprobada para implementación por solicitud del usuario.
- **Alcance:** frontend. No cambia el contrato ni se agregan funciones al cotizador.

| ID | Requisito |
|----|-----------|
| FR-009-01 | Al abrir `/`, el visitante DEBERÁ ver una portada sin iniciar sesión, con enlaces para comenzar una cotización y entrar a sus trabajos. |
| FR-009-02 | La portada DEBERÁ explicar con ilustraciones y lenguaje de taller cómo describir un trabajo, revisar medidas y precios, guardar cotizaciones y compartirlas con el cliente. |
| NFR-009-01 | La portada DEBERÁ funcionar desde 360 px y con teclado, conservar la paleta y los encabezados de la aplicación, y no leer datos de ninguna cuenta. |

**Aceptación:** abrir `/` en un navegador sin sesión: aparece la portada, las dos entradas conservan sus destinos y el cotizador sigue bajo sus controles existentes.
