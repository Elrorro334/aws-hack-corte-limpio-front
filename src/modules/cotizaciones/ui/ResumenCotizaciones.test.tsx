import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ResumenCotizacionesUsuario } from "../domain/modelos";
import { ResumenCotizaciones } from "./ResumenCotizaciones";

const RESUMEN_COMPLETO: ResumenCotizacionesUsuario = {
  activas: 12,
  archivadas: 2,
  porCompletar: 3,
  completo: true,
  mes: {
    periodo: "2026-12",
    cotizaciones: 4,
    totalCotizado: 45000,
    moneda: "MXN",
  },
};

describe("ResumenCotizaciones (T-006)", () => {
  it("CA_005_01_y_CA_005_03_MuestraTresTarjetasBotonConNombresAccesiblesYDisparaFiltros", async () => {
    const user = userEvent.setup();
    const onActivas = vi.fn();
    const onPorCompletar = vi.fn();
    const onMes = vi.fn();

    render(
      <ResumenCotizaciones
        resumen={RESUMEN_COMPLETO}
        onSeleccionarActivas={onActivas}
        onSeleccionarPorCompletar={onPorCompletar}
        onSeleccionarMes={onMes}
      />,
    );

    const btnActivas = screen.getByRole("button", { name: "12 cotizaciones activas, ver" });
    const btnPorCompletar = screen.getByRole("button", {
      name: "3 cotizaciones por completar, ver",
    });
    const btnMes = screen.getByRole("button", {
      name: "$45,000.00 cotizado en diciembre, 4 cotizaciones este mes, ver",
    });

    expect(btnActivas).toHaveTextContent("12 activas");
    expect(btnPorCompletar).toHaveTextContent("3 por completar");
    expect(btnMes).toHaveTextContent("$45,000.00 cotizado en diciembre");
    expect(btnMes).toHaveTextContent("4 cotizaciones este mes");
    expect(screen.queryByText("Conteo parcial")).not.toBeInTheDocument();

    await user.click(btnActivas);
    await user.click(btnPorCompletar);
    await user.click(btnMes);

    expect(onActivas).toHaveBeenCalledTimes(1);
    expect(onPorCompletar).toHaveBeenCalledTimes(1);
    expect(onMes).toHaveBeenCalledTimes(1);
  });

  it("CA_005_02_ConCompletoFalseMuestraPrefijoMasDeYNotaConteoParcial", () => {
    render(
      <ResumenCotizaciones
        resumen={{
          ...RESUMEN_COMPLETO,
          completo: false,
          mes: { ...RESUMEN_COMPLETO.mes, cotizaciones: 1 },
        }}
        onSeleccionarActivas={vi.fn()}
        onSeleccionarPorCompletar={vi.fn()}
        onSeleccionarMes={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Más de 12 cotizaciones activas, ver" })).toHaveTextContent(
      "Más de 12 activas",
    );
    expect(
      screen.getByRole("button", { name: "Más de 3 cotizaciones por completar, ver" }),
    ).toHaveTextContent("Más de 3 por completar");
    expect(screen.getByText("1 cotización este mes")).toBeInTheDocument();
    expect(screen.getByText("Conteo parcial")).toBeInTheDocument();
  });
});
