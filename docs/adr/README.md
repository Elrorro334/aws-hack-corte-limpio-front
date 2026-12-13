# Registro de decisiones de arquitectura (ADR)

Cada decisión relevante se documenta en un archivo `NNNN-titulo-corto.md` con el formato:

1. **Estado:** Propuesto · Aceptado · Reemplazado por ADR-NNNN · Obsoleto
2. **Contexto:** problema y restricciones.
3. **Decisión:** qué se eligió.
4. **Alternativas consideradas:** y por qué se descartaron.
5. **Consecuencias:** positivas, negativas y acciones derivadas.

Reglas:

- Los ADR no se editan una vez aceptados. Para cambiar una decisión se crea un ADR nuevo que reemplaza al anterior.
- Toda decisión aceptada se resume en `memory.md` con su ID `Dn`.
- Las decisiones de infraestructura del API viven en los ADR del backend.

## Índice

| ADR | Título | Estado | Fecha |
|-----|--------|--------|-------|
| [0001](0001-arquitectura-frontend-nextjs-amplify.md) | Frontend Next.js con Tailwind en Amplify Hosting | Aceptado, parcialmente reemplazado por 0003 | 2026-12-12 |
| [0002](0002-clean-architecture-frontend.md) | Clean Architecture en el frontend | Aceptado, ampliado por 0003 | 2026-12-12 |
| [0003](0003-bff-seguridad-y-cache.md) | BFF, seguridad nivel fintech y caché en servidor | Aceptado | 2026-12-12 |
| [0004](0004-estrategia-de-pruebas.md) | Estrategia de pruebas y umbrales de calidad | Aceptado | 2026-12-12 |
| [0005](0005-flujo-de-ramas-y-despliegue.md) | Flujo de ramas y despliegue solo desde `main` | Aceptado | 2026-12-12 |

Referencia: [ADR-0001 del backend](https://github.com/Elrorro334/aws-hack-corte-limpio-back/blob/main/docs/adr/0001-arquitectura-serverless-aws-cdk.md) (arquitectura serverless del API).
