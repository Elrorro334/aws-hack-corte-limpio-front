// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { ESQUEMA_BUSQUEDA_SERVIDOR, parsearFiltrosUrl } from "./filtrosServidor";

describe("server/cotizaciones/filtrosServidor", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ESQUEMA_BUSQUEDA_SERVIDOR_ValidaFronterasDeQEstadoFechasRangoYCursor", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T03:00:00Z")); // 2026-12-13 en CDMX

    // q fronteras exactas: 2 caracteres OK, espacios sin 2 chars falla, control 0x1f y 0x7f fallan
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ q: "ab" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ q: "  " }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ q: " a " }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ q: "ab\u001fc" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ q: "ab\u007fc" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ q: "ab c~" }).success).toBe(true);

    // estado enum completo
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ estado: "todas" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ estado: "completas" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ estado: "por_completar" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ estado: "otro" }).success).toBe(false);

    // fechas válidas, futuras e inválidas
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2026-12-13" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2026-12-14" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2026-02-29" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ hasta: "2026-12-13" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ hasta: "2026-12-14" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ hasta: "2026-04-31" }).success).toBe(false);

    // rango: mismo día OK, invertido falla, exacto 366 días OK, 367 días falla
    expect(
      ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2026-12-13", hasta: "2026-12-13" }).success,
    ).toBe(true);
    expect(
      ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2026-12-13", hasta: "2026-12-12" }).success,
    ).toBe(false);
    expect(
      ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2025-12-12", hasta: "2026-12-13" }).success,
    ).toBe(true);
    expect(
      ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ desde: "2025-12-11", hasta: "2026-12-13" }).success,
    ).toBe(false);

    // cursor regex fronteras
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ cursor: "abc_123-XYZ" }).success).toBe(true);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ cursor: "" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ cursor: "abc!" }).success).toBe(false);
    expect(ESQUEMA_BUSQUEDA_SERVIDOR.safeParse({ cursor: "a".repeat(161) }).success).toBe(false);
  });

  it("parsearFiltrosUrl_ManejaArreglosEstadosYLimitesDeFecha", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T03:00:00Z")); // 2026-12-13 en CDMX

    // Parámetros como arreglos se ignoran
    expect(
      parsearFiltrosUrl({
        vista: ["archivadas"],
        estado: ["completas"],
        desde: ["2026-12-01"],
        hasta: ["2026-12-13"],
      }),
    ).toEqual({ archivadas: false, estado: "todas" });

    // Mismo día y exacto 366 días se conservan
    expect(
      parsearFiltrosUrl({
        vista: "archivadas",
        estado: "por_completar",
        desde: "2026-12-13",
        hasta: "2026-12-13",
      }),
    ).toEqual({
      archivadas: true,
      estado: "por_completar",
      desde: "2026-12-13",
      hasta: "2026-12-13",
    });

    expect(parsearFiltrosUrl({ desde: "2025-12-12", hasta: "2026-12-13" })).toEqual({
      archivadas: false,
      estado: "todas",
      desde: "2025-12-12",
      hasta: "2026-12-13",
    });

    // Más de 366 días o invertido limpian ambos
    expect(parsearFiltrosUrl({ desde: "2025-12-11", hasta: "2026-12-13" })).toEqual({
      archivadas: false,
      estado: "todas",
    });
    expect(parsearFiltrosUrl({ desde: "2026-12-13", hasta: "2026-12-01" })).toEqual({
      archivadas: false,
      estado: "todas",
    });

    // Solo desde válido con hasta futura o inválida conserva solo desde
    expect(parsearFiltrosUrl({ desde: "2026-12-01", hasta: "2026-12-14" })).toEqual({
      archivadas: false,
      estado: "todas",
      desde: "2026-12-01",
    });
    expect(parsearFiltrosUrl({ desde: "2026-12-14", hasta: "2026-12-13" })).toEqual({
      archivadas: false,
      estado: "todas",
      hasta: "2026-12-13",
    });
    expect(parsearFiltrosUrl({ desde: "no-fecha", hasta: "no-fecha" })).toEqual({
      archivadas: false,
      estado: "todas",
    });
  });
});
