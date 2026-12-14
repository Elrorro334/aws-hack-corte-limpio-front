# Plan 007: Compartir por WhatsApp, vista pública y PDF membretado (interfaz)

- **Spec:** [spec.md](spec.md)
- **Estado:** Implementado y desplegado; pendientes la descarga real del PDF y el E2E móvil.

## 1. Resumen técnico

- **Módulos nuevos.** `src/modules/perfil/` (datos del taller) y `src/modules/compartir/` (pendientes, mensaje, WhatsApp, vista pública y PDF).
- **Grupos de rutas.** La app se mueve a `(app)`, que conserva `Encabezado` y la sesión. La vista pública vive en `(publico)`, con un layout mínimo sin sesión. El `layout.tsx` raíz queda solo con `<html>`, fuente y estilos. Ninguna URL cambia.
- **PDF.** Lo genera un route handler de Node.js con `@react-pdf/renderer` a partir de la instantánea que devuelve el back.

## 2. Diseño por capas (Clean Architecture, ADR-0002)

| Capa | Componentes | Requisitos |
|------|-------------|------------|
| Rutas | `app/(app)/perfil/page.tsx`. `app/(publico)/layout.tsx` (barra con logo, sin `Encabezado`). `app/(publico)/c/[token]/page.tsx` (Server Component, `generateMetadata` genérico, `notFound()` en 404). `app/(publico)/c/[token]/not-found.tsx`. `app/(publico)/c/[token]/pdf/route.ts` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`). Rutas existentes movidas a `app/(app)/…` sin cambiar segmentos. | FR-007-01, 15 a 22, NFR-007-03, 04, 05, 11 |
| Domain (`modules/compartir/domain`) | `pendientesLocales(cotizacion, perfil?)` con el mismo orden que el back. `armarMensaje(plantilla, datos)` (reemplazo literal de los cinco marcadores; sin evaluar plantillas). `asegurarEnlace(mensaje, enlace)`. `urlWhatsapp(mensaje, telefono?)`. `normalizarTelefono(texto)` (solo dígitos; acepta 10 dígitos, o 12 que empiecen con 52, y devuelve 10). `validarPlantilla`. `textoVigencia(fecha)` en es-MX. | FR-007-02, 05, 08 a 10 |
| Domain (`modules/perfil/domain`) | `PerfilTaller` y validaciones espejo del contrato. | FR-007-01 a 03 |
| Application | Puertos `PerfilGateway` y `CompartirGateway`. Casos de uso `obtenerPerfil`, `guardarPerfil`, `cambiarCliente`, `prepararCompartido` (GET y PUT según FR-007-07), `revocar`, `nuevoEnlace`. | FR-007-03, 04, 07, 13 |
| Infrastructure | `HttpPerfilGateway`, `HttpCompartirGateway` y mapeadores. | NFR-007-01 |
| UI | `FormularioPerfil` (marcadores insertables y vista previa), `CampoCliente`, `BotonCompartir`, `PanelPendientes`, `DialogoCompartir` (mensaje, número, acciones y estado), `InsigniaCompartida`, `AvisoDesactualizado`. Públicos: `VistaCotizacionPublica`, `TablaPartidasPublica` (tarjetas en móvil), `TotalesPublicos`, `AccionesContacto`, `BotonDescargarPdf` (fijo en móvil). | FR-007-04 a 18, NFR-007-09, 10 |
| PDF (`server/pdf`) | `DocumentoCotizacion.tsx` (componentes de `@react-pdf/renderer`: `Document`, `Page size="LETTER"`, `View fixed` para encabezado de tabla y pie con `render={({ pageNumber, totalPages }) => …}`). `estilosPdf.ts` (paleta de `globals.css` como constantes). `fuentes.ts` con `Font.register` de `src/server/pdf/fuentes/Inter-{Regular,SemiBold,Bold}.ttf` (licencia OFL en `src/server/pdf/fuentes/OFL.txt`). Logo leído de `public/logo-corte-limpio.png` con `fs`. `generarPdf(instantanea) → Buffer` con `renderToBuffer`. | FR-007-19 a 22, NFR-007-07, 08 |
| BFF | `api/perfil/route.ts` (GET, PUT). `api/cotizaciones/[id]/cliente/route.ts` (PUT). `api/cotizaciones/[id]/compartido/route.ts` (GET, PUT, DELETE). `server/publico/obtenerCotizacionPublica.ts` (`server-only`, sin sesión, 5 s). `server/seguridad/limiteIp.ts` (ventana deslizante en memoria por instancia, `Map` acotado a 10 000 IP). Middleware: para `/c/*`, `Referrer-Policy: no-referrer`, `X-Robots-Tag` y `no-store`. | NFR-007-01 a 06 |

## 3. Modelo de datos

Sin almacenamiento en el front. El número de WhatsApp y el mensaje editado viven solo en el estado del diálogo y se pierden al cerrarlo (NFR-007-02). El límite por IP vive en memoria de la instancia.

## 4. Contrato

Copia exacta del contrato del back con la spec 007 (versión menor que corresponda; prevista 0.7.0). Endpoints: `obtenerPerfil`, `guardarPerfil`, `cambiarCliente`, `obtenerCompartido`, `compartirCotizacion`, `revocarCompartido` y `leerCotizacionPublica`.

## 5. Dependencias nuevas

| Paquete | Uso | Notas |
|---------|-----|-------|
| `@react-pdf/renderer` (versión exacta, sin `^`) | Generar el PDF en el servidor. | MIT. Solo se importa desde `server/pdf` (`server-only`), así que no entra al bundle del navegador. Se agrega a `serverExternalPackages` si el empaquetado de Amplify lo requiere. |
| `pdf-parse` (dev, versión exacta) | Extraer texto del PDF en pruebas. | Solo en pruebas. |
| Inter TTF (archivos) | Fuente del PDF. | SIL Open Font License 1.1, incluida junto a las fuentes. |

`npm audit` sin vulnerabilidades altas ni críticas antes del PR (NFR-T).

## 6. Constitution Check

| Principio | Cumple | Evidencia |
|-----------|--------|-----------|
| P1 Cero secretos | ☑ | Sin variables nuevas. |
| P2 Todo en AWS | ☑ | Amplify existente; WhatsApp es solo un enlace que abre la app del usuario. |
| P3 Serverless pago por uso | ☑ | El PDF usa el cómputo SSR de Amplify por solicitud. |
| P4 Región us-east-2 | ☑ | Sin cambios. |
| P5 IaC con CDK | ☑ | Sin infraestructura nueva en el front. |
| P6 Spec antes que código | ☑ | Esta spec y la del back. |
| P7 La IA propone, el sistema calcula | ☑ | Página y PDF pintan importes de la instantánea (NFR-007-08). |
| P8 Commits pequeños | ☑ | Una tarea por commit. |
| P9 Contrato primero | ☑ | T-001. |
| P10 Simplicidad | ☑ | `wa.me` en lugar de API de terceros. |
| P11 Clean Architecture | ☑ | Módulos `perfil` y `compartir`; el PDF es un adaptador de salida en `server/pdf`. |
| P12 Calidad ≥ 90 % | ☑ | Vitest + MSW, `pdf-parse`, Playwright, axe y Lighthouse. |
| P13 Seguridad fintech / OWASP | ☑ | Matriz 6.1. |
| P14 Escalable y caché en servidor | ☑ | Sin estado compartido; vista pública sin caché porque es revocable. |
| P15 Ramas; solo `main` despliega | ☑ | `feature/007-compartir-cotizacion`, después del back. |

## 6.1 Matriz OWASP Top 10:2025

| Riesgo | Control en esta spec |
|--------|----------------------|
| A01 Broken Access Control | La vista pública solo expone la instantánea mínima del back; las rutas del dueño exigen sesión. |
| A02 Security Misconfiguration | `noindex`, `no-referrer`, `no-store` y CSP con nonce en `/c/*`. |
| A03 Software Supply Chain Failures | Dependencias con versión exacta y `npm audit`; fuentes locales, sin CDN. |
| A04 Cryptographic Failures | TLS; el token solo viaja en la ruta y nunca en `Referer` (`no-referrer`). |
| A05 Injection | Reemplazo literal de marcadores; `encodeURIComponent` en `wa.me`; React y `@react-pdf` escapan el texto; `volver` solo acepta rutas internas. |
| A06 Insecure Design | Bloqueo por pendientes; confirmación al revocar o regenerar; límite por IP. |
| A07 Authentication Failures | Rutas privadas con sesión; la pública no toca cookies. |
| A08 Software or Data Integrity Failures | Importes solo del back. |
| A09 Security Logging and Alerting Failures | Sin tokens, mensajes ni teléfonos en logs. |
| A10 Mishandling of Exceptional Conditions | 404 uniforme; error del PDF → 503 con página de reintento, sin trazas. |
