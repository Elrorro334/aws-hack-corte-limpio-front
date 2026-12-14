import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { exito, fallo, type Result } from "@/shared/core/result";
import type { AjusteMasivoResultado, GrupoLinea, MaterialPersonal } from "../domain/modelos";
import { CeldaPrecioEditable } from "./CeldaPrecioEditable";
import { ContadorPropios } from "./ContadorPropios";
import { DialogoAjusteMasivo } from "./DialogoAjusteMasivo";
import { DialogoBase } from "./DialogoBase";
import { DialogoConfirmacion } from "./DialogoConfirmacion";
import { DialogoNuevaLinea } from "./DialogoNuevaLinea";
import { DialogoNuevoVidrio } from "./DialogoNuevoVidrio";
import { InsigniaOrigen } from "./InsigniaOrigen";
import { InterruptorActivo } from "./InterruptorActivo";
import { TablaCategoria } from "./TablaCategoria";
import { TablaLineas } from "./TablaLineas";

const MAT_BASE: MaterialPersonal = {
  clave: "claro_6mm",
  nombre: "Vidrio claro 6 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 350,
  moneda: "MXN",
  origen: "base",
  activo: true,
};

const MAT_AJUSTADO: MaterialPersonal = {
  clave: "filtrasol_6mm",
  nombre: "Filtrasol 6 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 420,
  precioBase: 380,
  moneda: "MXN",
  origen: "ajustado",
  activo: true,
};

const MAT_PROPIO: MaterialPersonal = {
  clave: "templado_10mm",
  nombre: "Templado 10 mm",
  categoria: "vidrio",
  unidad: "m2",
  precioUnitario: 680,
  moneda: "MXN",
  origen: "propio",
  activo: false,
};

describe("catalogo/ui componentes unitarios", () => {
  it("ContadorPropios_AplicaEstilosLimiteYNormal", () => {
    const { rerender } = render(<ContadorPropios propios={199} maximoPropios={200} />);
    const texto = screen.getByText("199 de 200 materiales propios");
    expect(texto.className).toContain("text-xs font-medium");
    expect(texto.className).toContain("text-texto-secundario");
    expect(texto.className).not.toContain("text-peligro");

    rerender(<ContadorPropios propios={200} maximoPropios={200} />);
    const lleno = screen.getByText("200 de 200 materiales propios");
    expect(lleno.className).toContain("text-peligro");
    expect(lleno.className).not.toContain("text-texto-secundario");

    rerender(<ContadorPropios propios={201} maximoPropios={200} />);
    expect(screen.getByText("201 de 200 materiales propios").className).toContain("text-peligro");
  });

  it("InsigniaOrigen_MuestraTextoYClasesDeCadaOrigen", () => {
    const { rerender } = render(<InsigniaOrigen origen="base" />);
    const base = screen.getByText("Base");
    expect(base.className).toContain("inline-flex");
    expect(base.className).toContain("border-borde bg-fondo text-texto-secundario");

    rerender(<InsigniaOrigen origen="ajustado" />);
    const ajustado = screen.getByText("Ajustado");
    expect(ajustado.className).toContain("border-marca-azul/30 bg-marca-azul-suave text-marca-azul");

    rerender(<InsigniaOrigen origen="propio" />);
    const propio = screen.getByText("Propio");
    expect(propio.className).toContain("border-exito/30 bg-exito/10 text-exito");
  });

  it("InterruptorActivo_UsaDeshabilitadoFalsePorDefectoYEstilosYEtiquetas", async () => {
    const user = userEvent.setup({ delay: null });
    const onCambiar = vi.fn();
    const { rerender } = render(
      <InterruptorActivo nombre="Claro 6 mm" activo onCambiar={onCambiar} />,
    );

    const btnActivo = screen.getByRole("switch", { name: "Desactivar Claro 6 mm" });
    expect(btnActivo).not.toBeDisabled();
    const pistaActiva = btnActivo.firstElementChild as HTMLElement;
    const bolaActiva = pistaActiva.firstElementChild as HTMLElement;
    expect(pistaActiva.className).toContain("relative inline-flex");
    expect(pistaActiva.className).toContain("border-marca-azul bg-marca-azul");
    expect(bolaActiva.className).toContain("inline-block h-4 w-4");
    expect(bolaActiva.className).toContain("translate-x-5");

    await user.click(btnActivo);
    expect(onCambiar).toHaveBeenCalledWith(false);

    rerender(<InterruptorActivo nombre="Claro 6 mm" activo={false} onCambiar={onCambiar} />);
    const btnInactivo = screen.getByRole("switch", { name: "Activar Claro 6 mm" });
    const pistaInactiva = btnInactivo.firstElementChild as HTMLElement;
    const bolaInactiva = pistaInactiva.firstElementChild as HTMLElement;
    expect(pistaInactiva.className).toContain("border-borde bg-fondo");
    expect(bolaInactiva.className).toContain("translate-x-1");
  });

  it("DialogoConfirmacion_UsaProcesandoFalsePorDefecto", () => {
    render(
      <DialogoConfirmacion
        titulo="Confirmar"
        descripcion="Detalle"
        etiquetaConfirmar="Sí"
        onConfirmar={vi.fn()}
        onCerrar={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Cancelar" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Sí" })).not.toBeDisabled();
  });

  it("DialogoBase_AtrapaFocoTabShiftTab_RestauraFocoYLimpiaListenerYActualizaOnCerrar", () => {
    const disparador = document.createElement("button");
    disparador.textContent = "Abrir";
    document.body.appendChild(disparador);
    disparador.focus();

    const onCerrar1 = vi.fn();
    const onCerrar2 = vi.fn();

    const { rerender, unmount } = render(
      <DialogoBase titulo="Prueba" onCerrar={onCerrar1}>
        <button type="button">Medio</button>
        <button type="button">Ultimo</button>
      </DialogoBase>,
    );

    const dialogo = screen.getByRole("dialog", { name: "Prueba" });
    expect(dialogo).toHaveAttribute("tabindex", "-1");

    const btnCerrar = screen.getByRole("button", { name: "Cerrar diálogo" });
    const btnMedio = screen.getByRole("button", { name: "Medio" });
    const btnUltimo = screen.getByRole("button", { name: "Ultimo" });

    // Foco inicial en el primer enfocable
    expect(document.activeElement).toBe(btnCerrar);

    // Tecla distinta a Tab/Escape no mueve foco ni previene por defecto
    const evOtro = new KeyboardEvent("keydown", { key: "Enter", cancelable: true, bubbles: true });
    document.dispatchEvent(evOtro);
    expect(evOtro.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(btnCerrar);

    // Tab sin Shift en primero NO salta al último ni llama preventDefault
    const evTabPrimero = new KeyboardEvent("keydown", { key: "Tab", cancelable: true, bubbles: true });
    document.dispatchEvent(evTabPrimero);
    expect(evTabPrimero.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(btnCerrar);

    // Shift+Tab en primero envuelve al último
    const evShiftPrimero = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      cancelable: true,
      bubbles: true,
    });
    document.dispatchEvent(evShiftPrimero);
    expect(evShiftPrimero.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(btnUltimo);

    // Shift+Tab en último NO envuelve al primero
    const evShiftUltimo = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      cancelable: true,
      bubbles: true,
    });
    document.dispatchEvent(evShiftUltimo);
    expect(evShiftUltimo.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(btnUltimo);

    // Tab sin Shift en último envuelve al primero
    const evTabUltimo = new KeyboardEvent("keydown", { key: "Tab", cancelable: true, bubbles: true });
    document.dispatchEvent(evTabUltimo);
    expect(evTabUltimo.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(btnCerrar);

    // Shift+Tab en elemento del medio NO envuelve
    btnMedio.focus();
    const evShiftMedio = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      cancelable: true,
      bubbles: true,
    });
    document.dispatchEvent(evShiftMedio);
    expect(evShiftMedio.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(btnMedio);

    // Cambio de onCerrar usa el nuevo callback
    rerender(
      <DialogoBase titulo="Prueba" onCerrar={onCerrar2}>
        <button type="button">Medio</button>
        <button type="button">Ultimo</button>
      </DialogoBase>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCerrar1).not.toHaveBeenCalled();
    expect(onCerrar2).toHaveBeenCalledTimes(1);

    // Al desmontar restaura foco y remueve el listener de keydown
    unmount();
    expect(document.activeElement).toBe(disparador);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCerrar2).toHaveBeenCalledTimes(1);

    document.body.removeChild(disparador);
  });

  it("CeldaPrecioEditable_EnfocaSeleccionaCancelaConEscapeYValidaPrecioBase", async () => {
    const user = userEvent.setup({ delay: null });
    const onGuardar = vi.fn(async () => null);

    // origen=base aunque precioBase esté definido NO muestra tachado
    const { rerender } = render(
      <CeldaPrecioEditable
        nombre="Claro"
        precioUnitario={350}
        origen="base"
        precioBase={300}
        guardando={false}
        onGuardar={onGuardar}
      />,
    );
    expect(screen.queryByText("$300.00")).not.toBeInTheDocument();

    // origen=ajustado sin precioBase NO muestra tachado
    rerender(
      <CeldaPrecioEditable
        nombre="Claro"
        precioUnitario={350}
        origen="ajustado"
        guardando={false}
        onGuardar={onGuardar}
      />,
    );
    expect(screen.queryByText("$300.00")).not.toBeInTheDocument();

    // origen=ajustado con precioBase SÍ muestra tachado
    rerender(
      <CeldaPrecioEditable
        nombre="Claro"
        precioUnitario={350}
        origen="ajustado"
        precioBase={300}
        guardando={false}
        onGuardar={onGuardar}
      />,
    );
    expect(screen.getByText("$300.00")).toBeInTheDocument();

    // Al entrar en edición enfoca y selecciona el texto
    await user.click(screen.getByRole("button", { name: "Editar precio de Claro" }));
    const input = screen.getByRole("textbox", { name: "Nuevo precio de Claro" }) as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(input.value.length);

    // Error local se limpia al editar
    await user.clear(input);
    await user.type(input, "0{Enter}");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(onGuardar).not.toHaveBeenCalled();
    await user.type(input, "5");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Escape cancela y el blur posterior no dispara onGuardar
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);
    expect(onGuardar).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    // Reabrir y confirmar por blur guarda y sale de edición
    await user.click(screen.getByRole("button", { name: "Editar precio de Claro" }));
    const input2 = screen.getByRole("textbox", { name: "Nuevo precio de Claro" });
    await user.clear(input2);
    await user.type(input2, "410");
    fireEvent.blur(input2);
    await waitFor(() => {
      expect(onGuardar).toHaveBeenCalledWith("410");
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });
  });

  it("DialogoNuevaLinea_Limites1A10_QuitarFilaEspecifica_ErrorGeneral_CargandoYParcial", async () => {
    let resolver!: (v: ReturnType<typeof fallo>) => void;
    const promesaPendiente = new Promise<ReturnType<typeof fallo>>((r) => {
      resolver = r;
    });

    const onCrearLinea = vi
      .fn()
      .mockImplementationOnce(() => promesaPendiente)
      .mockResolvedValueOnce(
        exito([
          { acabado: "A1", precioTexto: "100", ok: false, mensajeError: "Error 1" },
          { acabado: "A2", precioTexto: "200", ok: false, mensajeError: "Error 2" },
        ]),
      )
      .mockResolvedValueOnce(
        exito([
          { acabado: "Natural", precioTexto: "310", ok: true },
          { acabado: "Blanco", precioTexto: "320", ok: true },
          { acabado: "Negro", precioTexto: "340", ok: false, mensajeError: "Dup" },
        ]),
      );

    render(<DialogoNuevaLinea onCrearLinea={onCrearLinea} onCerrar={vi.fn()} />);

    // Inicialmente 1 fila vacía y SIN botón quitar
    expect(screen.getByLabelText("Acabado 1")).toHaveValue("");
    expect(screen.getByLabelText("Precio por ml")).toHaveValue("");
    expect(screen.queryByRole("button", { name: /Quitar acabado/i })).not.toBeInTheDocument();

    // Agregar hasta 10 filas -> el botón desaparece al llegar a 10
    for (let i = 0; i < 9; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: /Agregar otro acabado/i }));
    }
    expect(screen.getAllByLabelText("Precio por ml")).toHaveLength(10);
    expect(screen.queryByRole("button", { name: /Agregar otro acabado/i })).not.toBeInTheDocument();

    // Verificar IDs únicos de las filas y quitar una fila específica
    const inputsAcabado = screen.getAllByPlaceholderText("Ej. Natural");
    const ids = new Set(inputsAcabado.map((el) => el.id));
    expect(ids.size).toBe(10);

    fireEvent.change(screen.getByLabelText("Acabado 1"), { target: { value: "Primero" } });
    fireEvent.change(screen.getByLabelText("Acabado 2"), { target: { value: "Segundo" } });
    fireEvent.change(screen.getByLabelText("Acabado 3"), { target: { value: "Tercero" } });
    // Quitar fila 2 y comprobar que quedan Primero y Tercero
    fireEvent.click(screen.getByRole("button", { name: "Quitar acabado 2" }));
    expect(screen.getAllByLabelText("Precio por ml")).toHaveLength(9);
    expect(screen.getByLabelText("Acabado 1")).toHaveValue("Primero");
    expect(screen.getByLabelText("Acabado 2")).toHaveValue("Tercero");

    // Quitar hasta quedar 2 filas
    for (let i = 0; i < 7; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Quitar acabado 3" }));
    }

    // Submit pendiente deshabilita controles (setGuardando(true) -> false) y muestra errorGeneral
    fireEvent.click(screen.getByRole("button", { name: "Crear línea" }));
    expect(screen.getByLabelText("Nombre de la línea")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();

    resolver(fallo({ codigo: "PARAMETROS_INVALIDOS", mensaje: "Nombre requerido" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nombre requerido");
    expect(screen.getByLabelText("Nombre de la línea")).not.toBeDisabled();

    // Editar nombre limpia errorGeneral
    fireEvent.change(screen.getByLabelText("Nombre de la línea"), { target: { value: "Eurovent" } });
    expect(screen.queryByText("Nombre requerido")).not.toBeInTheDocument();

    // Submit donde TODOS fallan -> NO muestra "Creados correctamente", conserva ambos fallidos con IDs distintos
    fireEvent.click(screen.getByRole("button", { name: "Crear línea" }));
    expect(await screen.findByText("Error 1")).toBeInTheDocument();
    expect(screen.getByText("Error 2")).toBeInTheDocument();
    expect(screen.queryByText(/Creados correctamente/i)).not.toBeInTheDocument();
    const idsPost = new Set(screen.getAllByPlaceholderText("Ej. Natural").map((el) => el.id));
    expect(idsPost.size).toBe(2);

    // Submit con 2 éxitos y 1 fallo -> lista separada por ", "
    fireEvent.click(screen.getByRole("button", { name: "Crear línea" }));
    expect(
      await screen.findByText(/Creados correctamente: Natural, Blanco\./i),
    ).toBeInTheDocument();
    expect(screen.getByText("Dup")).toBeInTheDocument();
  });

  it("DialogoAjusteMasivo_MuestraEtiquetasSignosYEstadosCargandoYErrores", async () => {
    const user = userEvent.setup({ delay: null });
    let resolver!: (v: Result<AjusteMasivoResultado>) => void;
    const promesa = new Promise<Result<AjusteMasivoResultado>>((r) => {
      resolver = r;
    });
    const onAplicar = vi.fn(() => promesa);

    const materiales: MaterialPersonal[] = [
      MAT_BASE,
      { ...MAT_BASE, clave: "mo_1", categoria: "mano_obra", nombre: "Armado" },
    ];
    render(<DialogoAjusteMasivo materiales={materiales} onAplicar={onAplicar} onCerrar={vi.fn()} />);

    // Error de validación al continuar vacío -> cambiar categoría limpia el error
    await user.click(screen.getByRole("button", { name: "Revisar y confirmar" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Categoría"), "vidrio");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Error nuevamente -> escribir porcentaje limpia el error
    await user.click(screen.getByRole("button", { name: "Revisar y confirmar" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Porcentaje de ajuste/i), "-5");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Vidrios con porcentaje negativo (sin signo + ni prefijo extra)
    expect(
      screen.getByText("Se aplicará -5 % a 1 materiales activos de Vidrios."),
    ).toBeInTheDocument();

    // Mano de obra con porcentaje positivo
    await user.selectOptions(screen.getByLabelText("Categoría"), "mano_obra");
    await user.clear(screen.getByLabelText(/Porcentaje de ajuste/i));
    await user.type(screen.getByLabelText(/Porcentaje de ajuste/i), "8");
    expect(
      screen.getByText("Se aplicará +8 % a 1 materiales activos de Mano de obra."),
    ).toBeInTheDocument();

    // Confirmar y verificar texto exacto con espacios y estado guardando
    await user.click(screen.getByRole("button", { name: "Revisar y confirmar" }));
    expect(
      screen.getByText((_, el) => el?.tagName === "P" && el.textContent === "Se aplicará +8 % a 1 materiales activos de Mano de obra."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirmar ajuste" }));
    expect(screen.getByRole("button", { name: "Volver" })).toBeDisabled();

    resolver(fallo({ codigo: "ERROR_INTERNO", mensaje: "Fallo ajuste" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Fallo ajuste");
    expect(screen.getByRole("button", { name: "Volver" })).not.toBeDisabled();
  });

  it("DialogoNuevoVidrio_DeshabilitaMientrasGuardaYLimpiaErrorAlEscribir", async () => {
    const user = userEvent.setup({ delay: null });
    let resolver!: (v: ReturnType<typeof fallo>) => void;
    const promesa = new Promise<ReturnType<typeof fallo>>((r) => {
      resolver = r;
    });
    const onCrear = vi
      .fn()
      .mockImplementationOnce(() => promesa)
      .mockResolvedValueOnce(fallo({ codigo: "PARAMETROS_INVALIDOS", mensaje: "Precio inválido" }));

    render(<DialogoNuevoVidrio onCrear={onCrear} onCerrar={vi.fn()} />);

    await user.type(screen.getByLabelText("Nombre del vidrio"), "Claro 8mm");
    await user.type(screen.getByLabelText("Precio por m² (MXN)"), "400");
    await user.click(screen.getByRole("button", { name: "Crear vidrio" }));

    expect(screen.getByLabelText("Nombre del vidrio")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();

    resolver(fallo({ codigo: "MATERIAL_DUPLICADO", mensaje: "Duplicado" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Duplicado");
    expect(screen.getByLabelText("Nombre del vidrio")).not.toBeDisabled();

    // Escribir en nombre limpia error
    await user.type(screen.getByLabelText("Nombre del vidrio"), " X");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Segundo error -> escribir en precio limpia error
    await user.click(screen.getByRole("button", { name: "Crear vidrio" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Precio inválido");
    await user.type(screen.getByLabelText("Precio por m² (MXN)"), "5");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("TablaCategoria_CubreVistaMovilYEscritorioConTodosLosOrigenesYCallbacks", async () => {
    const user = userEvent.setup({ delay: null });
    const onGuardarPrecio = vi.fn(async () => null);
    const onCambiarActivo = vi.fn();
    const onSolicitarRestablecer = vi.fn();
    const onSolicitarEliminar = vi.fn();

    const { container } = render(
      <TablaCategoria
        materiales={[MAT_BASE, MAT_AJUSTADO, MAT_PROPIO]}
        etiquetaPrecio="Precio (MXN/m²)"
        guardandoId="vidrio:claro_6mm"
        erroresPorId={{ "vidrio:templado_10mm": "Error en fila" }}
        onGuardarPrecio={onGuardarPrecio}
        onCambiarActivo={onCambiarActivo}
        onSolicitarRestablecer={onSolicitarRestablecer}
        onSolicitarEliminar={onSolicitarEliminar}
      />,
    );

    const vistaMovil = container.querySelector("ul") as HTMLElement;
    const vistaEscritorio = container.querySelector("table") as HTMLElement;

    for (const vista of [vistaMovil, vistaEscritorio]) {
      const scope = within(vista);
      // Solo la fila guardandoId está deshabilitada
      expect(scope.getByRole("button", { name: "Editar precio de Vidrio claro 6 mm" })).toBeDisabled();
      expect(scope.getByRole("switch", { name: "Desactivar Vidrio claro 6 mm" })).toBeDisabled();
      expect(scope.getByRole("button", { name: "Editar precio de Filtrasol 6 mm" })).not.toBeDisabled();

      // Solo ajustado tiene Restablecer (1 botón), solo propio tiene Eliminar (1 botón)
      const btnsRestablecer = scope.getAllByRole("button", { name: /Restablecer precio base/i });
      expect(btnsRestablecer).toHaveLength(1);
      await user.click(btnsRestablecer[0]);

      const btnsEliminar = scope.getAllByRole("button", { name: /^Eliminar$/i });
      expect(btnsEliminar).toHaveLength(1);
      await user.click(btnsEliminar[0]);

      // Interruptor y edición de precio
      await user.click(scope.getByRole("switch", { name: "Desactivar Filtrasol 6 mm" }));
      await user.click(scope.getByRole("button", { name: "Editar precio de Filtrasol 6 mm" }));
      const input = scope.getByRole("textbox", { name: "Nuevo precio de Filtrasol 6 mm" });
      await user.clear(input);
      await user.type(input, "450{Enter}");

      expect(scope.getByRole("alert")).toHaveTextContent("Error en fila");
    }

    expect(onSolicitarRestablecer).toHaveBeenCalledTimes(2);
    expect(onSolicitarRestablecer).toHaveBeenCalledWith(MAT_AJUSTADO);
    expect(onSolicitarEliminar).toHaveBeenCalledTimes(2);
    expect(onSolicitarEliminar).toHaveBeenCalledWith(MAT_PROPIO);
    expect(onCambiarActivo).toHaveBeenCalledTimes(2);
    expect(onCambiarActivo).toHaveBeenCalledWith(MAT_AJUSTADO, false);
    expect(onGuardarPrecio).toHaveBeenCalledTimes(2);
    expect(onGuardarPrecio).toHaveBeenCalledWith(MAT_AJUSTADO, "450");
  });

  it("TablaLineas_CubreVistaMovilYEscritorioConTodosLosOrigenesYCallbacks", async () => {
    const user = userEvent.setup({ delay: null });
    const pBase: MaterialPersonal = {
      ...MAT_BASE,
      clave: "euro_base",
      nombre: "Euro Base",
      categoria: "perfil",
      unidad: "ml",
    };
    const pAj: MaterialPersonal = {
      ...MAT_AJUSTADO,
      clave: "euro_aj",
      nombre: "Euro Ajustado",
      categoria: "perfil",
      unidad: "ml",
    };
    const pProp: MaterialPersonal = {
      ...MAT_PROPIO,
      clave: "euro_prop",
      nombre: "Euro Propio",
      categoria: "perfil",
      unidad: "ml",
    };

    const grupos: GrupoLinea[] = [
      {
        claveLinea: "propia:euro",
        nombreLinea: "Euro",
        esPropia: true,
        renombrable: false,
        acabados: [
          { material: pBase, nombreAcabado: "Base" },
          { material: pAj, nombreAcabado: "Ajustado" },
          { material: pProp, nombreAcabado: "Propio" },
        ],
      },
    ];

    const onGuardarPrecio = vi.fn(async () => null);
    const onCambiarActivo = vi.fn();
    const onSolicitarRestablecer = vi.fn();
    const onSolicitarEliminar = vi.fn();
    const onSolicitarAgregarAcabado = vi.fn();

    const { container } = render(
      <TablaLineas
        grupos={grupos}
        limiteAlcanzado={false}
        guardandoId="perfil:euro_base"
        erroresPorId={{ "perfil:euro_prop": "Error acabado" }}
        onGuardarPrecio={onGuardarPrecio}
        onCambiarActivo={onCambiarActivo}
        onSolicitarRestablecer={onSolicitarRestablecer}
        onSolicitarEliminar={onSolicitarEliminar}
        onSolicitarAgregarAcabado={onSolicitarAgregarAcabado}
        onSolicitarRenombrarLinea={vi.fn()}
        onSolicitarRenombrarAcabado={vi.fn()}
      />,
    );

    expect(screen.getByRole("region", { name: "Línea Euro" })).toBeInTheDocument();

    const vistaMovil = container.querySelector("ul") as HTMLElement;
    const vistaEscritorio = container.querySelector("table") as HTMLElement;

    for (const vista of [vistaMovil, vistaEscritorio]) {
      const scope = within(vista);
      expect(scope.getByRole("button", { name: "Editar precio de Euro Base" })).toBeDisabled();
      expect(scope.getByRole("switch", { name: "Desactivar Euro Base" })).toBeDisabled();
      expect(scope.getByRole("button", { name: "Editar precio de Euro Ajustado" })).not.toBeDisabled();

      const btnsRestablecer = scope.getAllByRole("button", { name: /Restablecer precio base/i });
      expect(btnsRestablecer).toHaveLength(1);
      await user.click(btnsRestablecer[0]);

      const btnsEliminar = scope.getAllByRole("button", { name: /^Eliminar$/i });
      expect(btnsEliminar).toHaveLength(1);
      await user.click(btnsEliminar[0]);

      await user.click(scope.getByRole("switch", { name: "Desactivar Euro Ajustado" }));
      await user.click(scope.getByRole("button", { name: "Editar precio de Euro Ajustado" }));
      const input = scope.getByRole("textbox", { name: "Nuevo precio de Euro Ajustado" });
      await user.clear(input);
      await user.type(input, "260{Enter}");

      expect(scope.getByRole("alert")).toHaveTextContent("Error acabado");
    }

    expect(onSolicitarRestablecer).toHaveBeenCalledTimes(2);
    expect(onSolicitarRestablecer).toHaveBeenCalledWith(pAj);
    expect(onSolicitarEliminar).toHaveBeenCalledTimes(2);
    expect(onSolicitarEliminar).toHaveBeenCalledWith(pProp);
    expect(onCambiarActivo).toHaveBeenCalledTimes(2);
    expect(onCambiarActivo).toHaveBeenCalledWith(pAj, false);
    expect(onGuardarPrecio).toHaveBeenCalledTimes(2);
    expect(onGuardarPrecio).toHaveBeenCalledWith(pAj, "260");
  });
});
