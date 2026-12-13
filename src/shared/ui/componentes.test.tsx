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
    expect(boton).toHaveAttribute("aria-busy", "false");
    expect(boton.className).toContain("inline-flex");
    expect(boton.className).toContain("bg-marca-azul");
    expect(boton.className.endsWith(" ")).toBe(false);
    expect(boton.className).not.toContain("dark:");

    await user.click(boton);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<Boton>Por defecto</Boton>);
    expect(screen.getByRole("button", { name: "Por defecto" }).className).toContain("bg-marca-azul");

    rerender(
      <Boton variante="secundario" cargando onClick={onClick}>
        Guardando
      </Boton>,
    );
    const botonCargando = screen.getByRole("button", { name: "Guardando" });
    expect(botonCargando).toBeDisabled();
    expect(botonCargando).toHaveAttribute("aria-busy", "true");
    expect(botonCargando.className).toContain("border-borde");
    await user.click(botonCargando);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Boton variante="peligro" disabled>
        Eliminar
      </Boton>,
    );
    const botonPeligro = screen.getByRole("button", { name: "Eliminar" });
    expect(botonPeligro).toBeDisabled();
    expect(botonPeligro.className).toContain("bg-peligro");

    rerender(
      <Boton variante="fantasma" type="submit">
        Cancelar
      </Boton>,
    );
    const botonFantasma = screen.getByRole("button", { name: "Cancelar" });
    expect(botonFantasma).toHaveAttribute("type", "submit");
    expect(botonFantasma.className).toContain("bg-transparent");
  });

  it("Tarjeta_RenderizaContenidoEnFondoClaro", () => {
    const { container } = render(
      <Tarjeta className="extra">
        <p>Contenido</p>
      </Tarjeta>,
    );
    const section = container.querySelector("section");
    expect(section).toHaveTextContent("Contenido");
    expect(section?.className).toContain("bg-superficie");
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
    const ayuda = screen.getByText("Máximo 2000 caracteres");
    expect(ayuda).toHaveAttribute("id", "desc-ayuda");
    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveAttribute("id", "desc-error");
    expect(alerta).toHaveTextContent("Campo requerido");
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
    const { rerender, container } = render(<Insignia tono="exito" texto="Completa" />);
    expect(screen.getByText("Completa")).toBeInTheDocument();
    expect(container.querySelector("span.border-exito\\/40")).toHaveTextContent("Completa");
    expect(container.querySelectorAll("svg")).toHaveLength(1);

    rerender(<Insignia tono="alerta" texto="Incompleta" />);
    expect(screen.getByText("Incompleta")).toBeInTheDocument();
    expect(container.querySelector("span.border-alerta\\/40")).toHaveTextContent("Incompleta");
    expect(container.querySelectorAll("svg")).toHaveLength(1);

    rerender(<Insignia tono="peligro" texto="Sin precio" />);
    expect(screen.getByText("Sin precio")).toBeInTheDocument();
    expect(container.querySelector("span.border-peligro\\/40")).toHaveTextContent("Sin precio");
    expect(container.querySelectorAll("svg")).toHaveLength(1);

    rerender(<Insignia tono="neutro" texto="Borrador" />);
    expect(screen.getByText("Borrador")).toBeInTheDocument();
    expect(container.querySelector("span.border-borde")).toHaveTextContent("Borrador");
    expect(container.querySelector("svg")).toBeNull();
  });
});
