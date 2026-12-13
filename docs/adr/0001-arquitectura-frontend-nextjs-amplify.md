# ADR-0001: Frontend Next.js con Tailwind en Amplify Hosting

- **Estado:** Aceptado, parcialmente reemplazado por [ADR-0003](0003-bff-seguridad-y-cache.md) (el navegador ya no llama al API directo ni usa `NEXT_PUBLIC_API_BASE_URL`)
- **Fecha:** 2026-12-12

## Contexto

El MVP necesita una interfaz rápida de construir, clara para un taller de vidriería y desplegada dentro de AWS sin costo fijo por hora. El backend expone un HTTP API en `us-east-2` (ver ADR-0001 del backend).

## Decisión

| Tema | Elección | Motivo |
|------|----------|--------|
| Framework | Next.js con App Router y TypeScript | Productividad, ruteo y build estático o híbrido. |
| Estilos | Tailwind CSS solo en modo claro | Consistencia visual y alcance acotado; sin mantener dos temas. |
| Datos | `fetch` a `NEXT_PUBLIC_API_BASE_URL` desde componentes cliente, tipos generados del contrato OpenAPI | Un solo origen de verdad para formas de datos. |
| Hosting | AWS Amplify Hosting en `us-east-2`, conectado a la rama `main` | Pago por minutos de build y tráfico, sin servidores; soporta Next.js. |
| Configuración | Variables de entorno de Amplify y `.env.local` ignorado por Git | Cero secretos versionados. |

## Alternativas consideradas

- **S3 + CloudFront con exportación estática:** más barato aún, pero requiere más configuración manual o CDK adicional. Queda como alternativa si Amplify presenta problemas.
- **Vercel u otro hosting externo:** viola la regla de mantenerse en AWS.
- **Tema oscuro:** fuera de alcance para el MVP.

## Consecuencias

- Positivas: despliegue continuo desde GitHub, costo cercano a cero, tipos alineados con el API.
- Negativas: la URL pública de Amplify debe registrarse en el CORS del backend; las variables `NEXT_PUBLIC_*` son visibles en el navegador, por lo que nunca deben contener secretos.
- Excepción a la constitución P5: para el MVP la app de Amplify Hosting se conecta al repositorio desde la consola. Si hay tiempo se declara con CDK; mientras tanto la configuración se documenta en `memory.md`.
- Acciones: crear la app (T-001), configurar Amplify al tener la URL del API, registrar el dominio en `memory.md` de ambos repos.
