import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Encabezado } from "./Encabezado";

describe("shared/ui/Encabezado", () => {
  it("renderizaMarcaNavegacionYCierraSesion", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: {
        href: "http://localhost:3000/cotizar",
        origin: "http://localhost:3000",
        assign: assignMock,
      },
    });

    let resolver!: (resp: Response) => void;
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((res) => {
          resolver = res;
        }),
    );

    const { container } = render(<Encabezado />);

    const logo = container.querySelector("img");
    expect(logo).not.toBeNull();
    expect(logo).toHaveAttribute("alt", "");
    expect(logo?.getAttribute("src")).toContain("isotipo-corte-limpio.png");
    expect(logo).toHaveAttribute("width", "40");
    expect(logo).toHaveAttribute("height", "40");

    const tituloMarca = screen.getByText("Corte Limpio");
    expect(tituloMarca).toBeInTheDocument();
    expect(tituloMarca.className).toContain("text-marca-marino");
    expect(screen.getByText("Copiloto de vidriería y aluminio")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nueva cotización" })).toHaveAttribute("href", "/cotizar");

    const boton = screen.getByRole("button", { name: "Cerrar sesión" });
    await user.click(boton);
    expect(screen.getByRole("button", { name: "Saliendo..." })).toBeDisabled();

    resolver(
      new Response(JSON.stringify({ ok: true, redirectTo: "/sesion-cerrada" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
      expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");
    });

    // URL absoluta externa (Cognito logout) se asigna sin prefijo de origin
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, redirectTo: "https://auth.ejemplo.com/logout?x=1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    render(<Encabezado />);
    await user.click(screen.getAllByRole("button", { name: "Cerrar sesión" })[0]);
    expect(assignMock).toHaveBeenLastCalledWith("https://auth.ejemplo.com/logout?x=1");

    // Respuesta no-OK (500) también redirige a /sesion-cerrada
    fetchMock.mockResolvedValueOnce(new Response("Error", { status: 500 }));
    render(<Encabezado />);
    await user.click(screen.getAllByRole("button", { name: "Cerrar sesión" })[0]);
    expect(assignMock).toHaveBeenLastCalledWith("http://localhost:3000/sesion-cerrada");

    // Sin redirectTo explícito usa /sesion-cerrada por defecto
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    render(<Encabezado />);
    await user.click(screen.getAllByRole("button", { name: "Cerrar sesión" })[0]);
    expect(assignMock).toHaveBeenLastCalledWith("http://localhost:3000/sesion-cerrada");
    fetchMock.mockRestore();
  });

  it("cerrarSesion_AnteFalloDeRed_RedirigeASesionCerrada", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: {
        href: "http://localhost:3000/cotizar",
        origin: "http://localhost:3000",
        assign: assignMock,
      },
    });

    const fetchMock = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("red"));
    render(<Encabezado />);
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");
    fetchMock.mockRestore();
  });
});
