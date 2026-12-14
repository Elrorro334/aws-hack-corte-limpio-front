import type { Result } from "@/shared/core/result";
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

export interface CatalogoGateway {
  obtenerPersonal(): Promise<Result<CatalogoPersonal>>;
  crearVidrio(entrada: CrearVidrioEntrada): Promise<Result<MaterialPersonal>>;
  crearPerfil(entrada: CrearPerfilEntrada): Promise<Result<MaterialPersonal>>;
  actualizar(
    categoria: CategoriaCatalogo,
    clave: string,
    entrada: ActualizarMaterialEntrada,
  ): Promise<Result<MaterialPersonal>>;
  borrar(categoria: CategoriaCatalogo, clave: string): Promise<Result<void>>;
  aplicarAjusteMasivo(entrada: AjusteMasivoEntrada): Promise<Result<AjusteMasivoResultado>>;
}
