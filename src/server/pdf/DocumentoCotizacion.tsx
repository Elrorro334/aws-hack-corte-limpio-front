import "server-only";
import { Document, Image, Page, Text, View } from "@react-pdf/renderer";
import { ZONA_HORARIA_MX } from "@/shared/core/fechas";
import { formatearMxn } from "@/shared/core/moneda";
import type { CotizacionPublicaDto } from "../publico/obtenerCotizacionPublica";
import { estilosPdf } from "./estilosPdf";

const FORMATEADOR_FECHA_LARGA = new Intl.DateTimeFormat("es-MX", {
  timeZone: ZONA_HORARIA_MX,
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatearFechaLargaPdf(valor: string): string {
  const soloFecha = /^\d{4}-\d{2}-\d{2}$/.test(valor);
  const fecha = new Date(soloFecha ? `${valor}T12:00:00Z` : valor);
  if (Number.isNaN(fecha.getTime())) {
    return valor;
  }
  return FORMATEADOR_FECHA_LARGA.format(fecha);
}

export interface DocumentoCotizacionProps {
  cotizacion: CotizacionPublicaDto;
  logoBuffer?: Buffer;
}

export function DocumentoCotizacion({
  cotizacion,
  logoBuffer,
}: Readonly<DocumentoCotizacionProps>) {
  const porcentajeIva = Math.round(cotizacion.totales.ivaTasa * 100);
  const fechaEmitida = formatearFechaLargaPdf(cotizacion.emitidaEn);
  const fechaVigencia = formatearFechaLargaPdf(cotizacion.vigenteHasta);

  return (
    <Document
      title={`Cotización ${cotizacion.folio}`}
      author={cotizacion.taller.nombre}
      creator="Corte Limpio"
    >
      <Page size="LETTER" style={estilosPdf.pagina}>
        {/* Encabezado */}
        <View style={estilosPdf.encabezado}>
          {logoBuffer ? (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={logoBuffer} style={estilosPdf.logo} />
          ) : (
            <Text style={estilosPdf.tituloDocumento}>CORTE LIMPIO</Text>
          )}
          <View style={estilosPdf.encabezadoDerecha}>
            <Text style={estilosPdf.tituloDocumento}>COTIZACIÓN</Text>
            <Text style={estilosPdf.metaTexto}>{cotizacion.folio}</Text>
            <Text style={estilosPdf.metaTexto}>Emitida el {fechaEmitida}</Text>
          </View>
        </View>

        {/* Bloques De / Para */}
        <View style={estilosPdf.bloquesPartes}>
          <View style={estilosPdf.bloqueParte}>
            <Text style={estilosPdf.etiquetaParte}>De</Text>
            <Text style={estilosPdf.nombreParte}>{cotizacion.taller.nombre}</Text>
            {cotizacion.taller.telefono ? (
              <Text style={estilosPdf.detalleParte}>Tel. {cotizacion.taller.telefono}</Text>
            ) : null}
            {cotizacion.taller.correo ? (
              <Text style={estilosPdf.detalleParte}>{cotizacion.taller.correo}</Text>
            ) : null}
            {cotizacion.taller.ciudad ? (
              <Text style={estilosPdf.detalleParte}>{cotizacion.taller.ciudad}</Text>
            ) : null}
          </View>

          <View style={estilosPdf.bloqueParte}>
            <Text style={estilosPdf.etiquetaParte}>Para</Text>
            <Text style={estilosPdf.nombreParte}>{cotizacion.cliente}</Text>
          </View>
        </View>

        {/* Encabezado de tabla repetido en cada página */}
        <View fixed style={estilosPdf.tablaEncabezado}>
          <Text style={estilosPdf.colNum}>#</Text>
          <Text style={estilosPdf.colConcepto}>Concepto y especificación</Text>
          <Text style={estilosPdf.colCant}>Cant.</Text>
          <Text style={estilosPdf.colPrecio}>Precio unitario</Text>
          <Text style={estilosPdf.colImporte}>Importe</Text>
        </View>

        {/* Renglones de partidas */}
        {cotizacion.partidas.map((partida, indice) => (
          <View
            key={partida.numero}
            wrap={false}
            style={
              indice % 2 === 1
                ? [estilosPdf.tablaFila, estilosPdf.tablaFilaAlterna]
                : estilosPdf.tablaFila
            }
          >
            <Text style={estilosPdf.colNum}>{partida.numero}</Text>
            <View style={estilosPdf.colConcepto}>
              <Text style={estilosPdf.conceptoTitulo}>{partida.concepto}</Text>
              <Text style={estilosPdf.conceptoDetalle}>
                {partida.medidas} · {partida.linea} {partida.acabado} · Vidrio {partida.vidrio}
              </Text>
              <Text style={estilosPdf.conceptoDetalle}>
                Vidrio {partida.areaVidrioM2.toFixed(2)} m² · Perfil{" "}
                {partida.metrosLinealesPerfil.toFixed(2)} ml
              </Text>
            </View>
            <Text style={estilosPdf.colCant}>{partida.cantidad}</Text>
            <Text style={estilosPdf.colPrecio}>{formatearMxn(partida.precioUnitario)}</Text>
            <Text style={estilosPdf.colImporte}>{formatearMxn(partida.importe)}</Text>
          </View>
        ))}

        {/* Caja de totales (valores exactos de la instantánea, sin recalcular) */}
        <View wrap={false} style={estilosPdf.totalesContenedor}>
          <View style={estilosPdf.totalesFila}>
            <Text>Subtotal</Text>
            <Text>{formatearMxn(cotizacion.totales.subtotal)}</Text>
          </View>
          <View style={estilosPdf.totalesFila}>
            <Text>IVA ({porcentajeIva} %)</Text>
            <Text>{formatearMxn(cotizacion.totales.iva)}</Text>
          </View>
          <View style={estilosPdf.totalesFilaFinal}>
            <Text>Total</Text>
            <Text>{formatearMxn(cotizacion.totales.total)}</Text>
          </View>
        </View>

        {/* Vigencia */}
        <Text style={estilosPdf.vigencia}>Precios válidos hasta el {fechaVigencia}.</Text>

        {/* Condiciones comerciales */}
        {cotizacion.condiciones ? (
          <View wrap={false} style={estilosPdf.condicionesCaja}>
            <Text style={estilosPdf.condicionesTitulo}>Condiciones comerciales</Text>
            <Text style={estilosPdf.condicionesTexto}>{cotizacion.condiciones}</Text>
          </View>
        ) : null}

        {/* Pie fijo en todas las páginas */}
        <View fixed style={estilosPdf.pie}>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Corte Limpio · Cotización ${cotizacion.folio} · Página ${pageNumber} de ${totalPages}`
            }
          />
          <Text>Documento informativo. No es un comprobante fiscal (CFDI).</Text>
        </View>
      </Page>
    </Document>
  );
}
