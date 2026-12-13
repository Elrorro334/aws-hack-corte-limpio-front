import type { components } from "@/shared/infrastructure/api/tipos";
import type {
  Cotizacion,
  MaterialCatalogo,
  Partida,
  PartidaEntrada,
} from "../domain/modelos";

export type CotizacionDto = components["schemas"]["Cotizacion"];
export type PartidaDto = components["schemas"]["Partida"];
export type PartidaEntradaDto = components["schemas"]["PartidaEntrada"];
export type CatalogoDto = components["schemas"]["Catalogo"];
export type MaterialDto = components["schemas"]["Material"];

export function mapearPartida(dto: PartidaDto): Partida {
  return {
    id: dto.id ?? "",
    tipoPieza: dto.tipoPieza,
    anchoMm: dto.anchoMm ?? null,
    altoMm: dto.altoMm ?? null,
    cantidad: dto.cantidad,
    lineaAluminio: dto.lineaAluminio ?? null,
    acabado: dto.acabado ?? null,
    vidrio: dto.vidrio ?? null,
    notas: dto.notas ?? null,
    estado: dto.estado,
    preguntas: [...dto.preguntas],
    materialesFaltantes: [...dto.materialesFaltantes],
    areaVidrioM2: dto.areaVidrioM2 ?? null,
    metrosLinealesPerfil: dto.metrosLinealesPerfil ?? null,
    importe: dto.importe ?? null,
  };
}

export function mapearCotizacion(dto: CotizacionDto): Cotizacion {
  return {
    id: dto.id,
    estado: dto.estado,
    cliente: dto.cliente ?? null,
    descripcion: dto.descripcion,
    partidas: dto.partidas.map(mapearPartida),
    totales: { ...dto.totales },
    creadaEn: dto.creadaEn,
    actualizadaEn: dto.actualizadaEn ?? null,
  };
}

export function mapearPartidaEntradaADto(partida: PartidaEntrada): PartidaEntradaDto {
  return {
    ...(partida.id ? { id: partida.id } : {}),
    tipoPieza: partida.tipoPieza,
    anchoMm: partida.anchoMm,
    altoMm: partida.altoMm,
    cantidad: partida.cantidad,
    lineaAluminio: partida.lineaAluminio,
    acabado: partida.acabado,
    vidrio: partida.vidrio,
    notas: partida.notas,
  };
}

export function mapearCatalogo(dto: CatalogoDto): MaterialCatalogo[] {
  return dto.materiales.map((m: MaterialDto) => ({ ...m }));
}
