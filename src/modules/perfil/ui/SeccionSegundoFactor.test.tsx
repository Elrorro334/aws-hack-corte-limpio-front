import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import type { SegundoFactorGateway } from "../application/puertoSegundoFactor";
import { SeccionSegundoFactor } from "./SeccionSegundoFactor";

const INACTIVO = { disponible: true, activo: false };
const ACTIVO = { disponible: true, activo: true };
const ALTA = { secreto: "ABCD2345EFGH", enlace: "otpauth://totp/x?secret=ABCD2345EFGH" };
const REAUTH = { codigo: "REAUTENTICACION_REQUERIDA" as const, mensaje: "Vuelve a entrar." };

function gateway(parcial: Partial<SegundoFactorGateway> = {}): SegundoFactorGateway {
  return {
    obtener: vi.fn(async () => exito(INACTIVO)),
    iniciar: vi.fn(async () => exito(ALTA)),
    confirmar: vi.fn(async () => exito(ACTIVO)),
    desactivar: vi.fn(async () => exito(INACTIVO)),
    ...parcial,
  };
}

describe("SeccionSegundoFactor", () => {
  it("activaConLaClaveYElCodigo", async () => {
    const user = userEvent.setup();
    const puerto = gateway();
    render(<SeccionSegundoFactor gateway={puerto} />);

    expect(await screen.findByRole("status")).toHaveTextContent("Desactivada");
    await user.click(screen.getByRole("button", { name: "Activar verificación en dos pasos" }));
    expect(screen.getByText("ABCD 2345 EFGH")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir en mi aplicación de autenticación" })).toHaveAttribute(
      "href",
      ALTA.enlace,
    );
    await user.type(screen.getByLabelText("Código de 6 dígitos"), " 12345");
    await user.click(screen.getByRole("button", { name: "Confirmar código" }));

    expect(puerto.confirmar).toHaveBeenCalledWith("12345");
    expect(screen.getByRole("status")).toHaveTextContent("Activada");
    expect(screen.queryByLabelText("Código de 6 dígitos")).not.toBeInTheDocument();
  });

  it("muestraElCodigoIncorrectoYPermiteCancelar", async () => {
    const user = userEvent.setup();
    const puerto = gateway({
      confirmar: vi.fn(async () => fallo({ codigo: "CODIGO_INCORRECTO" as const, mensaje: "Código malo." })),
    });
    render(<SeccionSegundoFactor gateway={puerto} />);

    await user.click(await screen.findByRole("button", { name: /Activar/ }));
    await user.click(screen.getByRole("button", { name: "Confirmar código" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Código malo.");
    expect(screen.queryByRole("link", { name: "Volver a iniciar sesión" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("button", { name: /Activar/ })).toBeInTheDocument();
  });

  it("pideConfirmacionAntesDeQuitarla", async () => {
    const user = userEvent.setup();
    const puerto = gateway({ obtener: vi.fn(async () => exito(ACTIVO)) });
    render(<SeccionSegundoFactor gateway={puerto} />);

    await user.click(await screen.findByRole("button", { name: "Quitar verificación en dos pasos" }));
    await user.click(screen.getByRole("button", { name: "Conservar" }));
    expect(puerto.desactivar).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Quitar verificación en dos pasos" }));
    await user.click(screen.getByRole("button", { name: "Sí, quitar" }));
    expect(screen.getByRole("status")).toHaveTextContent("Desactivada");
  });

  it("ofreceVolverAIniciarSesionCuandoElCambioLoExige", async () => {
    const user = userEvent.setup();
    const puerto = gateway({
      iniciar: vi.fn(async () => fallo(REAUTH)),
      desactivar: vi.fn(async () => fallo(REAUTH)),
      obtener: vi.fn(async () => exito(ACTIVO)),
    });
    render(<SeccionSegundoFactor gateway={puerto} />);

    await user.click(await screen.findByRole("button", { name: /Quitar/ }));
    await user.click(screen.getByRole("button", { name: "Sí, quitar" }));

    expect(screen.getByRole("status")).toHaveTextContent("Activada");
    expect(screen.getByRole("link", { name: "Volver a iniciar sesión" })).toHaveAttribute(
      "href",
      "/api/auth/login?returnTo=/perfil&reautenticar=1",
    );
  });

  it("muestraElErrorDeAltaYElDeLectura", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <SeccionSegundoFactor gateway={gateway({ iniciar: vi.fn(async () => fallo(REAUTH)) })} />,
    );
    await user.click(await screen.findByRole("button", { name: /Activar/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Vuelve a entrar.");
    unmount();

    render(<SeccionSegundoFactor gateway={gateway({ obtener: vi.fn(async () => fallo(REAUTH)) })} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Vuelve a entrar.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("noSeMuestraCuandoNoEstaDisponibleNiActualizaTrasDesmontar", async () => {
    const obtener = vi.fn(async () => exito({ disponible: false, activo: false }));
    const { container } = render(<SeccionSegundoFactor gateway={gateway({ obtener })} />);
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());

    let resolver: (v: ReturnType<typeof exito<typeof ACTIVO>>) => void = () => undefined;
    const lenta = vi.fn(() => new Promise<ReturnType<typeof exito<typeof ACTIVO>>>((r) => (resolver = r)));
    const vista = render(<SeccionSegundoFactor gateway={gateway({ obtener: lenta })} />);
    vista.unmount();
    resolver(exito(ACTIVO));
    expect(lenta).toHaveBeenCalledTimes(1);
  });

  it("bloqueaLosBotonesMientrasEsperaRespuesta", async () => {
    const user = userEvent.setup();
    const pendiente = <T,>() => {
      let resolver: (valor: T) => void = () => undefined;
      const promesa = new Promise<T>((r) => (resolver = r));
      return { promesa, resolver: (valor: T) => resolver(valor) };
    };
    const inicio = pendiente<ReturnType<typeof exito<typeof ALTA>>>();
    const confirmacion = pendiente<ReturnType<typeof exito<typeof ACTIVO>>>();
    const baja = pendiente<ReturnType<typeof exito<typeof INACTIVO>>>();
    render(
      <SeccionSegundoFactor
        gateway={gateway({
          iniciar: vi.fn(() => inicio.promesa),
          confirmar: vi.fn(() => confirmacion.promesa),
          desactivar: vi.fn(() => baja.promesa),
        })}
      />,
    );

    const activar = await screen.findByRole("button", { name: /Activar/ });
    await user.click(activar);
    expect(activar).toBeDisabled();
    inicio.resolver(exito(ALTA));

    expect(await screen.findByLabelText("Código de 6 dígitos")).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Confirmar código" }));
    expect(screen.getByRole("button", { name: "Confirmar código" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    confirmacion.resolver(exito(ACTIVO));

    await user.click(await screen.findByRole("button", { name: /Quitar/ }));
    await user.click(screen.getByRole("button", { name: "Sí, quitar" }));
    expect(screen.getByRole("button", { name: "Sí, quitar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Conservar" })).toBeDisabled();
    baja.resolver(exito(INACTIVO));

    expect(await screen.findByRole("button", { name: /Activar/ })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Sí, quitar" })).not.toBeInTheDocument();
  });
});
