import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Boton, Campo, IndicadorCarga, Insignia, Tarjeta } from "./index";

describe("Componentes base de shared/ui (modo claro)", () => {
  it("Boton_RenderizaVariantesYEstadoCargando_DeshabilitaSinEmitirClick", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(
      <Boton variante="primario" onClick={onClick}>
        Guardar
      </Boton>,
    );

    const boton = screen.getByRole("button", { name: "Guardar" });
    expect(boton).toHaveAttribute("type", "button");
    expect(boton).not.toBeDisabled();
    expect(boton.className).not.toContain("dark:");

    await user.click(boton);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Boton variante="secundario" cargando onClick={onClick}>
        Guardando
      </Boton>,
    );
    const botonCargando = screen.getByRole("button", { name: "Guardando" });
    expect(botonCargando).toBeDisabled();
    expect(botonCargando).toHaveAttribute("aria-busy", "true");

    rerender(
      <Boton variante="peligro" disabled>
        Eliminar
      </Boton>,
    );
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeDisabled();

    rerender(
      <Boton variante="fantasma" type="submit">
        Cancelar
      </Boton>,
    );
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveAttribute("type", "submit");
  });

  it("Tarjeta_RenderizaContenidoEnFondoClaro", () => {
    const { container } = render(
      <Tarjeta className="extra">
        <p>Contenido</p>
      </Tarjeta>,
    );
    const section = container.querySelector("section");
    expect(section).toHaveTextContent("Contenido");
    expect(section?.className).toContain("bg-white");
    expect(section?.className).toContain("extra");
    expect(section?.className).not.toContain("dark:");
  });

  it("Campo_AsociaEtiquetaOpcionalAyudaYError", () => {
    render(
      <Campo id="desc" etiqueta="Descripción" opcional ayuda="Máximo 2000 caracteres" error="Campo requerido">
        <input id="desc" />
      </Campo>,
    );

    expect(screen.getByLabelText("Descripción")).toBeInTheDocument();
    expect(screen.getByText("Opcional")).toBeInTheDocument();
    expect(screen.getByText("Máximo 2000 caracteres")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Campo requerido");
  });

  it("Campo_SinOpcionales_NoMuestraAlertas", () => {
    render(
      <Campo id="cliente" etiqueta="Cliente">
        <input id="cliente" />
      </Campo>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Opcional")).not.toBeInTheDocument();
  });

  it("IndicadorCarga_MuestraMensajeAccesible", () => {
    const { rerender } = render(<IndicadorCarga />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando...");

    rerender(<IndicadorCarga mensaje="Interpretando trabajo..." />);
    expect(screen.getByRole("status")).toHaveTextContent("Interpretando trabajo...");
  });

  it("Insignia_RenderizaTodosLosTonos", () => {
    const { rerender } = render(<Insignia tono="exito" texto="Completa" />);
    expect(screen.getByText("Completa")).toBeInTheDocument();

    rerender(<Insignia tono="alerta" texto="Incompleta" />);
    expect(screen.getByText("Incompleta")).toBeInTheDocument();

    rerender(<Insignia tono="peligro" texto="Sin precio" />);
    expect(screen.getByText("Sin precio")).toBeInTheDocument();

    rerender(<Insignia tono="neutro" texto="Borrador" />);
    expect(screen.getByText("Borrador")).toBeInTheDocument();
  });
});
