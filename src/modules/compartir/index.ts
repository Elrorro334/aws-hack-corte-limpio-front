import { crearCasosUsoCompartir } from "./application/casosUso";
import { HttpCompartirGateway } from "./infrastructure/HttpCompartirGateway";

export const casosUsoCompartir = crearCasosUsoCompartir(new HttpCompartirGateway());

export type { CasosUsoCompartir, ResultadoPrepararCompartido } from "./application/casosUso";
export type {
  CompartirGateway,
  CotizacionClienteActualizado,
  OpcionesCompartir,
} from "./application/puertos";
export type {
  CompartidoCotizacion,
  CotizacionParaValidarCompartir,
  CotizacionPublica,
  PartidaPublica,
  PendienteCompartir,
  TallerPublico,
  TotalesPublicos,
} from "./domain/modelos";
export {
  MARCADORES_PLANTILLA,
  MAX_LONGITUD_MENSAJE,
  MAX_LONGITUD_PLANTILLA,
  PLANTILLA_DEFECTO,
  TOKEN_PUBLICO_RE,
  armarMensaje,
  asegurarEnlace,
  esTokenPublicoValido,
  normalizarTelefono,
  pendientesLocales,
  sanitizarVolver,
  textoVigencia,
  urlWhatsapp,
  validarPlantilla,
} from "./domain/reglas";
export { AvisoDesactualizado } from "./ui/AvisoDesactualizado";
export { BotonCompartir } from "./ui/BotonCompartir";
export { CampoCliente } from "./ui/CampoCliente";
export { DialogoCompartir } from "./ui/DialogoCompartir";
export { InsigniaCompartida } from "./ui/InsigniaCompartida";
export { PanelPendientes } from "./ui/PanelPendientes";
export { VistaCotizacionPublica } from "./ui/publico/VistaCotizacionPublica";
