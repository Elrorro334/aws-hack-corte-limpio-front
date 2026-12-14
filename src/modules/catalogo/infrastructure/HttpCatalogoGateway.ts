import type { Result } from "@/shared/core/result";
import { TIMEOUT_DEFECTO_MS, ejecutarFetchJson } from "@/shared/infrastructure/http";
import type { CatalogoGateway } from "../application/puertos";
import type {
  ActualizarMaterialEntrada,
  AjusteMasivoEntrada,
  AjusteMasivoResultado,
  CatalogoPersonal,
  CategoriaCatalogo,
  CrearPerfilEntrada,
  CrearVidrioEntrada,
  MaterialPersonal,
} from "../domain/modelos";

export class HttpCatalogoGateway implements CatalogoGateway {
  constructor(private readonly timeoutMs: number = TIMEOUT_DEFECTO_MS) {}

  private async intentarRenovarSesion(): Promise<boolean> {
    const res = await ejecutarFetchJson<{ renovada: boolean }>(
      "/api/auth/refresh",
      { method: "POST" },
      this.timeoutMs,
    );
    return res.ok && res.valor.renovada;
  }

  private async ejecutarConRenovacion<T>(url: string, init: RequestInit): Promise<Result<T>> {
    const primero = await ejecutarFetchJson<T>(url, init, this.timeoutMs);
    if (!primero.ok && primero.error.codigo === "NO_AUTENTICADO") {
      const renovada = await this.intentarRenovarSesion();
      if (renovada) {
        return ejecutarFetchJson<T>(url, init, this.timeoutMs);
      }
    }
    return primero;
  }

  obtenerPersonal(): Promise<Result<CatalogoPersonal>> {
    return this.ejecutarConRenovacion<CatalogoPersonal>("/api/catalogo/personal", {
      method: "GET",
    });
  }

  crearVidrio(entrada: CrearVidrioEntrada): Promise<Result<MaterialPersonal>> {
    return this.ejecutarConRenovacion<MaterialPersonal>("/api/catalogo/materiales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoria: "vidrio",
        nombre: entrada.nombre,
        precioUnitario: entrada.precioUnitario,
      }),
    });
  }

  crearPerfil(entrada: CrearPerfilEntrada): Promise<Result<MaterialPersonal>> {
    return this.ejecutarConRenovacion<MaterialPersonal>("/api/catalogo/materiales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoria: "perfil",
        linea: entrada.linea,
        acabado: entrada.acabado,
        precioUnitario: entrada.precioUnitario,
      }),
    });
  }

  actualizar(
    categoria: CategoriaCatalogo,
    clave: string,
    entrada: ActualizarMaterialEntrada,
  ): Promise<Result<MaterialPersonal>> {
    const cuerpo: Record<string, unknown> = {};
    if (entrada.precioUnitario !== undefined) {
      cuerpo.precioUnitario = entrada.precioUnitario;
    }
    if (entrada.activo !== undefined) {
      cuerpo.activo = entrada.activo;
    }
    if (entrada.nombre !== undefined) {
      cuerpo.nombre = entrada.nombre;
    }
    return this.ejecutarConRenovacion<MaterialPersonal>(
      `/api/catalogo/materiales/${encodeURIComponent(categoria)}/${encodeURIComponent(clave)}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      },
    );
  }

  borrar(categoria: CategoriaCatalogo, clave: string): Promise<Result<void>> {
    return this.ejecutarConRenovacion<void>(
      `/api/catalogo/materiales/${encodeURIComponent(categoria)}/${encodeURIComponent(clave)}`,
      { method: "DELETE" },
    );
  }

  aplicarAjusteMasivo(entrada: AjusteMasivoEntrada): Promise<Result<AjusteMasivoResultado>> {
    return this.ejecutarConRenovacion<AjusteMasivoResultado>("/api/catalogo/ajustes-masivos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": entrada.idempotencyKey,
      },
      body: JSON.stringify({
        categoria: entrada.categoria,
        porcentaje: entrada.porcentaje,
      }),
    });
  }
}
