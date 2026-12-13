import { describe, expect, it } from "vitest";
import { exito, fallo } from "./result";

describe("shared/core/result", () => {
  it("exito_EnvuelveValorConBanderaOk", () => {
    const res = exito({ id: "01ABC" });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.valor).toEqual({ id: "01ABC" });
    }
  });

  it("fallo_EnvuelveErrorConMetadatosOpcionales", () => {
    const res = fallo({
      codigo: "LIMITE_EXCEDIDO",
      mensaje: "Demasiadas solicitudes.",
      solicitudId: "req-1",
      reintentarEnSegundos: 15,
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.codigo).toBe("LIMITE_EXCEDIDO");
      expect(res.error.mensaje).toBe("Demasiadas solicitudes.");
      expect(res.error.solicitudId).toBe("req-1");
      expect(res.error.reintentarEnSegundos).toBe(15);
    }
  });
});
