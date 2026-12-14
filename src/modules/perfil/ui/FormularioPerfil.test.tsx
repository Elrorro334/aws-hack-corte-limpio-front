import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { exito, fallo } from "@/shared/core/result";
import { crearCasosUsoPerfil } from "../application/casosUso";
import type { PerfilGateway } from "../application/puertos";
import type { PerfilTallerEntrada } from "../domain/modelos";
import { PLANTILLA_MENSAJE_DEFECTO } from "../domain/reglas";
import { FormularioPerfil } from "./FormularioPerfil";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("perfil/ui/FormularioPerfil (CA-007-01, CA-007-02)", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  it("CA_007_01_GuardaPerfilConTelefonoNormalizadoYRegresaACotizacionConCompartir", async () => {
    const user = userEvent.setup();
    let cuerpoEnviado: PerfilTallerEntrada | null = null;
    const gateway: PerfilGateway = {
      obtenerPerfil: vi.fn(async () => exito(null)),
      guardarPerfil: vi.fn(async (entrada) => {
        cuerpoEnviado = entrada;
        return exito({
          ...entrada,
          vigenciaDias: entrada.vigenciaDias ?? 15,
          plantillaMensaje: entrada.plantillaMensaje ?? PLANTILLA_MENSAJE_DEFECTO,
          actualizadoEn: "2026-12-13T18:00:00Z",
        });
      }),
    };

    const casosUso = crearCasosUsoPerfil(gateway);
    render(
      <FormularioPerfil
        perfilInicial={null}
        volver="/cotizaciones/01JFA1234567890ABCDEFGHJKM"
        casosUso={casosUso}
      />,
    );

    expect(screen.getByRole("link", { name: "Volver a la cotización" })).toHaveAttribute(
      "href",
      "/cotizaciones/01JFA1234567890ABCDEFGHJKM",
    );

    await user.type(screen.getByLabelText(/Nombre del taller/i), "Aluminios El Corte");
    await user.type(screen.getByLabelText(/Teléfono/i), "(55) 1234-5678");
    await user.type(screen.getByLabelText(/Correo electrónico/i), "ventas@elcorte.mx");
    await user.type(screen.getByLabelText(/Ciudad/i), "CDMX");
    const vigencia = screen.getByLabelText(/Vigencia de las cotizaciones/i);
    await user.clear(vigencia);
    await user.type(vigencia, "20");
    await user.type(screen.getByLabelText(/Condiciones comerciales/i), "50 % anticipo.");

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(
        "/cotizaciones/01JFA1234567890ABCDEFGHJKM?compartir=1",
      );
    });
    expect(cuerpoEnviado).toMatchObject({
      nombreTaller: "Aluminios El Corte",
      telefono: "5512345678",
      correo: "ventas@elcorte.mx",
      ciudad: "CDMX",
      vigenciaDias: 20,
      condiciones: "50 % anticipo.",
    });
  });

  it("CA_007_01_IgnoraVolverExternoYPermiteInsertarMarcadores", async () => {
    const user = userEvent.setup();
    const gateway: PerfilGateway = {
      obtenerPerfil: vi.fn(async () => exito(null)),
      guardarPerfil: vi.fn(async (entrada) =>
        exito({
          ...entrada,
          vigenciaDias: entrada.vigenciaDias ?? 15,
          plantillaMensaje: entrada.plantillaMensaje ?? PLANTILLA_MENSAJE_DEFECTO,
          actualizadoEn: "2026-12-13T18:00:00Z",
        }),
      ),
    };

    const casosUso = crearCasosUsoPerfil(gateway);
    render(
      <FormularioPerfil
        perfilInicial={{
          nombreTaller: "Taller Inicial",
          vigenciaDias: 15,
          plantillaMensaje: "Hola {enlace}",
          actualizadoEn: "2026-12-13T18:00:00Z",
        }}
        volver="https://evil.com"
        casosUso={casosUso}
      />,
    );

    expect(screen.queryByRole("link", { name: "Volver a la cotización" })).not.toBeInTheDocument();

    const campoPlantilla = screen.getByLabelText(/Mensaje para WhatsApp/i) as HTMLTextAreaElement;
    campoPlantilla.setSelectionRange(5, 5);
    const callbacks: FrameRequestCallback[] = [];
    const rafSpy = vi
      .spyOn(globalThis, "requestAnimationFrame")
      .mockImplementation((cb: FrameRequestCallback) => {
        callbacks.push(cb);
        return callbacks.length;
      });
    await user.click(screen.getByRole("button", { name: "+ {cliente}" }));
    expect(campoPlantilla).toHaveValue("Hola {cliente}{enlace}");
    expect(callbacks).toHaveLength(1);
    callbacks[0](0);
    expect(campoPlantilla.selectionStart).toBe(14);
    expect(campoPlantilla.selectionEnd).toBe(14);
    expect(document.activeElement).toBe(campoPlantilla);
    rafSpy.mockRestore();
    expect(screen.getByLabelText("Vista previa del mensaje")).toHaveTextContent("Sra. María López");

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Datos del taller guardados.");
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("CA_007_02_RechazaPlantillaSinEnlaceYMuestraErrorDelServidor", async () => {
    const user = userEvent.setup();
    const guardarSpy = vi.fn(async () =>
      fallo({ codigo: "ERROR_INTERNO" as const, mensaje: "Error temporal al guardar." }),
    );
    const gateway: PerfilGateway = {
      obtenerPerfil: vi.fn(async () => exito(null)),
      guardarPerfil: guardarSpy,
    };

    const casosUso = crearCasosUsoPerfil(gateway);
    render(
      <FormularioPerfil
        perfilInicial={{
          nombreTaller: "Taller Norte",
          vigenciaDias: 15,
          plantillaMensaje: PLANTILLA_MENSAJE_DEFECTO,
          actualizadoEn: "2026-12-13T18:00:00Z",
        }}
        casosUso={casosUso}
      />,
    );

    const textarea = screen.getByLabelText(/Mensaje para WhatsApp/i);
    await user.clear(textarea);
    await user.type(textarea, "Hola cliente, te paso los datos.");

    expect(screen.getByRole("alert")).toHaveTextContent("{enlace}");

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(guardarSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "+ {enlace}" }));
    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Error temporal al guardar.");
    });
  });

  it("FormularioPerfil_InicializaCamposLimpiaEstadoGuardadoAlEditarYValidaAriaInvalid", async () => {
    const user = userEvent.setup();
    const gateway: PerfilGateway = {
      obtenerPerfil: vi.fn(async () => exito(null)),
      guardarPerfil: vi.fn(async (entrada) =>
        exito({
          nombreTaller: entrada.nombreTaller,
          vigenciaDias: entrada.vigenciaDias ?? 15,
          plantillaMensaje: entrada.plantillaMensaje ?? PLANTILLA_MENSAJE_DEFECTO,
          actualizadoEn: "2026-12-13T18:00:00Z",
        }),
      ),
    };

    const casosUso = crearCasosUsoPerfil(gateway);
    render(
      <FormularioPerfil
        perfilInicial={{
          nombreTaller: "Taller Sur",
          telefono: "5511223344",
          correo: "hola@sur.mx",
          ciudad: "Puebla",
          vigenciaDias: 25,
          condiciones: "Contado",
          plantillaMensaje: "Hola {enlace}",
          actualizadoEn: "2026-12-13T18:00:00Z",
        }}
        casosUso={casosUso}
      />,
    );

    expect(screen.getByLabelText(/Teléfono/i)).toHaveValue("5511223344");
    expect(screen.getByLabelText(/Correo electrónico/i)).toHaveValue("hola@sur.mx");
    expect(screen.getByLabelText(/Ciudad/i)).toHaveValue("Puebla");
    expect(screen.getByLabelText(/Vigencia de las cotizaciones/i)).toHaveValue(25);
    expect(screen.getByLabelText(/Mensaje para WhatsApp/i)).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Incluye siempre \{enlace\} para que tu cliente pueda abrir la cotización/i),
    ).toBeInTheDocument();

    // Guardar sin telefono devuelto limpia el campo y muestra status guardado
    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toHaveTextContent("Datos del taller guardados.");
    expect(screen.getByLabelText(/Teléfono/i)).toHaveValue("");

    // Insertar marcador también limpia el mensaje de guardado
    await user.click(screen.getByRole("button", { name: "+ {folio}" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    // Editar cualquier campo limpia el mensaje de guardado
    await user.type(screen.getByLabelText(/Nombre del taller/i), " X");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Teléfono/i), "5512345678");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Correo electrónico/i), "a");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Ciudad/i), "a");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toBeInTheDocument();
    const campoVigencia = screen.getByLabelText(/Vigencia de las cotizaciones/i);
    await user.clear(campoVigencia);
    await user.type(campoVigencia, "20");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Condiciones comerciales/i), ".");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Guardar datos del taller/i }));
    expect(await screen.findByRole("status")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Mensaje para WhatsApp/i), "!");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    // Plantilla inválida activa aria-invalid=true
    await user.clear(screen.getByLabelText(/Mensaje para WhatsApp/i));
    await user.type(screen.getByLabelText(/Mensaje para WhatsApp/i), "Sin link");
    expect(screen.getByLabelText(/Mensaje para WhatsApp/i)).toHaveAttribute("aria-invalid", "true");
  });
});
