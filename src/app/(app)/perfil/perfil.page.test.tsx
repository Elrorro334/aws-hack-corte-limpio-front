import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerPerfilServidor } from "@/server/perfil/obtenerPerfil";
import PerfilError from "./error";
import PerfilLoading from "./loading";
import PerfilPage from "./page";

const { llamarBackendMock, resolverSesionMock, redirectMock } = vi.hoisted(() => ({
  llamarBackendMock: vi.fn(),
  resolverSesionMock: vi.fn(),
  redirectMock: vi.fn((ruta: string) => {
    throw new Error(`REDIRECT:${ruta}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => redirectMock(ruta),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/server/cotizaciones/sesionServidor", () => ({
  resolverSesionServidor: () => resolverSesionMock(),
}));

vi.mock("@/server/api/respuestaBff", () => ({
  llamarBackendConRenovacion: (peticion: unknown) => llamarBackendMock(peticion),
}));

describe("app/(app)/perfil y server/perfil/obtenerPerfil", () => {
  beforeEach(() => {
    llamarBackendMock.mockReset();
    resolverSesionMock.mockReset();
    redirectMock.mockClear();
    resolverSesionMock.mockResolvedValue({
      accessToken: "tok",
      expiresAt: Date.now() + 60_000,
      modo: "local",
    });
  });

  it("obtenerPerfilServidor_Maneja200_404_401_y_500", async () => {
    llamarBackendMock.mockResolvedValueOnce({
      resultado: {
        status: 200,
        datos: {
          nombreTaller: "Vidriería Central",
          vigenciaDias: 15,
          plantillaMensaje: "Hola {enlace}",
          actualizadoEn: "2026-12-13T18:00:00Z",
        },
      },
    });
    expect((await obtenerPerfilServidor())?.nombreTaller).toBe("Vidriería Central");

    llamarBackendMock.mockResolvedValueOnce({
      resultado: { status: 404, datos: { codigo: "PERFIL_NO_ENCONTRADO", mensaje: "No" } },
    });
    expect(await obtenerPerfilServidor()).toBeNull();

    llamarBackendMock.mockResolvedValueOnce({
      resultado: { status: 401, datos: { codigo: "NO_AUTENTICADO", mensaje: "No" } },
    });
    await expect(obtenerPerfilServidor()).rejects.toThrow("REDIRECT:/sesion-cerrada");

    llamarBackendMock.mockResolvedValueOnce({
      resultado: { status: 500, datos: { codigo: "ERROR_INTERNO", mensaje: "Boom" } },
    });
    await expect(obtenerPerfilServidor()).rejects.toThrow("No fue posible cargar los datos del taller.");
  });

  it("PerfilPage_LoadingYError_RenderizanCorrectamente", async () => {
    llamarBackendMock.mockResolvedValueOnce({
      resultado: { status: 404, datos: { codigo: "PERFIL_NO_ENCONTRADO", mensaje: "No" } },
    });

    const elemento = await PerfilPage({
      searchParams: Promise.resolve({ volver: ["/cotizaciones/01ABC"] }),
    });
    render(elemento);
    expect(screen.getByRole("heading", { name: "Datos de mi taller" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a la cotización" })).toHaveAttribute(
      "href",
      "/cotizaciones/01ABC",
    );

    const { rerender } = render(<PerfilLoading />);
    expect(screen.getByText("Cargando datos del taller...")).toBeInTheDocument();

    const resetMock = vi.fn();
    rerender(<PerfilError error={new Error("x")} reset={resetMock} />);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(resetMock).toHaveBeenCalledTimes(1);
  });
});
