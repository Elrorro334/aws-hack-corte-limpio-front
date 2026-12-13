# ADR-0003: BFF, seguridad nivel fintech y caché en servidor

- **Estado:** Aceptado
- **Fecha:** 2026-12-12
- **Amplía:** ADR-0002 (agrega la capa de servidor BFF).
- **Modifica la constitución:** sí, P13 y P14 compartidos con el backend.

## Contexto

El API ahora exige autenticación con Cognito (ADR-0003 del backend). Guardar tokens en el navegador (`localStorage` o memoria accesible a JavaScript) los expone a XSS, lo que es inaceptable en un nivel fintech. Además se pide caché en servidor y cumplimiento de OWASP Top 10:2025.

## Decisión

### Patrón Backend for Frontend (BFF)

```
Navegador ──(cookie httpOnly, mismo origen)──► Next.js BFF (src/server, route handlers /api/*) ──(Bearer JWT)──► API Gateway + WAF ──► Lambda
```

- El navegador solo habla con `/api/*` del mismo origen. Nunca ve tokens.
- Inicio de sesión con managed login de Cognito, Authorization Code con PKCE y `state`/`nonce`, resuelto en el servidor.
- Tokens en cookies `__Host-` con `HttpOnly`, `Secure`, `SameSite=Strict` y `Path=/`, cifradas con una llave del entorno de Amplify (nunca en el repositorio). Renovación con refresh token del lado del servidor.
- El BFF adjunta el access token al llamar al backend, valida `Origin` en métodos que cambian estado y propaga `Idempotency-Key` y `X-Request-Id`.
- Cierre de sesión revoca el refresh token y borra las cookies.

### Capas actualizadas (amplía ADR-0002)

| Capa | Ubicación | Responsabilidad |
|------|-----------|-----------------|
| Servidor (BFF) | `src/server/` | `auth/` (flujo OIDC, sesión en cookies), `api/` (cliente al backend con token), `cache/` (caché de servidor), `seguridad/` (validación de origen, encabezados). Solo se importa desde route handlers y Server Components. Marcado con `server-only`. |
| Route handlers | `src/app/api/**/route.ts` | Entrada HTTP del BFF; delgados, delegan en `src/server`. |
| Infrastructure del módulo | `src/modules/<modulo>/infrastructure/` | `HttpCotizacionesGateway` llama a `/api/*` del mismo origen, no al backend directo. |

`NEXT_PUBLIC_API_BASE_URL` se reemplaza por `API_BASE_URL`, variable solo de servidor, para no exponer el backend al navegador. Las variables de Cognito del servidor tampoco llevan prefijo `NEXT_PUBLIC_`.

### Encabezados y políticas del navegador (A02, A05)

- Content Security Policy estricta con nonce por solicitud, `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- `Strict-Transport-Security` con `preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva, `Cross-Origin-Opener-Policy: same-origin`.
- Prohibido `dangerouslySetInnerHTML`; el texto que viene del modelo se renderiza como texto.
- Sin `console.log` de datos de usuario en producción.

### Caché en servidor (P14)

| Dato | Dónde | Política |
|------|-------|----------|
| Catálogo de precios | Caché de datos de Next.js en el BFF (`unstable_cache` o `fetch` con `revalidate`) | 5 minutos, etiqueta `catalogo` para invalidar. Igual para todos los usuarios porque no es dato personal. |
| Cotizaciones | Sin caché compartida en el BFF | Datos del usuario: `Cache-Control: private, no-store`. La caché por usuario vive en el backend (ADR-0005 del backend). |
| Recursos estáticos | CDN de Amplify | Inmutables con hash en el nombre. |

### Matriz OWASP Top 10:2025 en el frontend

| Riesgo | Control |
|--------|---------|
| A01 Broken Access Control | Rutas protegidas por sesión en middleware; el backend vuelve a autorizar. |
| A02 Security Misconfiguration | Encabezados de seguridad, CSP con nonce, sin source maps públicos en producción. |
| A03 Software Supply Chain Failures | `package-lock.json`, `npm ci`, `npm audit` sin altas o críticas, SBOM. |
| A04 Cryptographic Failures | Cookies cifradas `__Host-`, solo HTTPS. |
| A05 Injection | Sin HTML crudo, validación de formularios, CSP. |
| A06 Insecure Design | BFF sin tokens en el navegador; el cliente no calcula precios. |
| A07 Authentication Failures | Cognito con PKCE y MFA, cookies `SameSite=Strict`, cierre de sesión con revocación. |
| A08 Software or Data Integrity Failures | Sin scripts de terceros; Subresource Integrity si se agregan. |
| A09 Security Logging and Alerting Failures | Logs del BFF estructurados con `X-Request-Id`, sin datos personales. |
| A10 Mishandling of Exceptional Conditions | Error boundaries, mensajes genéricos, timeouts. |

## Alternativas consideradas

- **Tokens en el navegador con Amplify Auth del lado cliente:** más simple, pero el token queda al alcance de XSS.
- **Exportación estática sin servidor:** impide el BFF y las cookies httpOnly.
- **Caché de cotizaciones en el BFF:** riesgo de mezclar datos entre usuarios; se deja al backend con claves por usuario.

## Consecuencias

- Positivas: tokens fuera del alcance de JavaScript, superficie del backend oculta, caché segura.
- Negativas: el hosting debe soportar SSR (Amplify lo hace) y hay una capa más que probar.
- Acciones: spec 001 con NFR de sesión, CSP y BFF; tareas de BFF y autenticación; `NEXT_PUBLIC_API_BASE_URL` sustituida por `API_BASE_URL`.
