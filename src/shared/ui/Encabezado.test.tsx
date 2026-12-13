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
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true, redirectTo: "/sesion-cerrada" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<Encabezado />);

    expect(screen.getByText("Corte Limpio")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nueva cotización" })).toHaveAttribute("href", "/cotizar");

    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
    expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");
    fetchMock.mockRestore();
  });

  it("cerrarSesion_AnteFalloDeRed_RedirigeASesionCerrada", async () => {
    const user = userEvent.setup();
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { origin: "http://localhost:3000", assign: assignMock },
    });

    const fetchMock = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("red"));
    render(<Encabezado />);
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    expect(assignMock).toHaveBeenCalledWith("http://localhost:3000/sesion-cerrada");
    fetchMock.mockRestore();
  });
});
