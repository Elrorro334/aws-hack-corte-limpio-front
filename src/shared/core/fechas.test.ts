import { describe, expect, it } from "vitest";
import {
  MAX_DIAS_RANGO,
  MS_POR_DIA,
  ZONA_HORARIA_MX,
  fechaHoyCdmx,
  parsearFechaUtc,
  tieneCaracterControl,
} from "./fechas";

describe("shared/core/fechas", () => {
  it("formatea fechaHoyCdmx en America/Mexico_City con formato YYYY-MM-DD", () => {
    expect(ZONA_HORARIA_MX).toBe("America/Mexico_City");
    expect(MS_POR_DIA).toBe(86_400_000);
    expect(MAX_DIAS_RANGO).toBe(366);
    // 2026-12-14T03:30:00Z corresponde a las 21:30 del 2026-12-13 en CDMX (UTC-6)
    expect(fechaHoyCdmx(new Date("2026-12-14T03:30:00Z"))).toBe("2026-12-13");
    expect(fechaHoyCdmx(new Date("2026-01-05T18:00:00Z"))).toBe("2026-01-05");
  });

  it("parsearFechaUtc valida formato estricto y calendario real", () => {
    expect(parsearFechaUtc("2026-12-13")).toBe(Date.UTC(2026, 11, 13));
    expect(parsearFechaUtc("2024-02-29")).toBe(Date.UTC(2024, 1, 29));
    // Formato con prefijo o sufijo extra debe rechazarse
    expect(parsearFechaUtc("x2026-12-13")).toBeNull();
    expect(parsearFechaUtc("2026-12-13x")).toBeNull();
    expect(parsearFechaUtc("2026-1-5")).toBeNull();
    // Fechas imposibles (desbordamiento de año, mes o día)
    expect(parsearFechaUtc("2025-02-29")).toBeNull();
    expect(parsearFechaUtc("2026-13-01")).toBeNull();
    expect(parsearFechaUtc("2026-00-10")).toBeNull();
    expect(parsearFechaUtc("2026-04-31")).toBeNull();
  });

  it("tieneCaracterControl detecta U+0000..U+001F y U+007F", () => {
    expect(tieneCaracterControl("Texto limpio 123")).toBe(false);
    expect(tieneCaracterControl("a\u0000b")).toBe(true);
    expect(tieneCaracterControl("a\u001fb")).toBe(true);
    expect(tieneCaracterControl("a\u007fb")).toBe(true);
    expect(tieneCaracterControl("a b")).toBe(false);
  });
});
