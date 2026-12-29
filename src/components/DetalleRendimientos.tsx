import { fechaDelDia, formatearDiaMes, formatearMomento, pesosEnteros } from "../lib/format";
import {
  DIAS_REFERENCIA,
  MONTO_REFERENCIA,
  opcionesBilleteras,
  opcionesPlazoFijo,
  type Billetera,
  type PlazoFijo,
} from "../lib/rendimientos";
import ListaRendimientos from "./ListaRendimientos";

interface Props {
  /** null si esa serie no llegó y tampoco había una guardada */
  bancos: PlazoFijo[] | null;
  billeteras: Billetera[] | null;
  /** Cuándo se consultó el plazo fijo: la fuente no informa la fecha de esas tasas */
  consultado: number | null;
}

const SIN_DATO = "No se pudo obtener el dato.";

/** Todas las tasas, lo que muestra la tarjeta de rendimientos abierta. */
export default function DetalleRendimientos({ bancos, billeteras, consultado }: Props) {
  const fechas = [...new Set((billeteras ?? []).map((b) => b.fecha))].sort();
  const dia = (fecha: string) => formatearDiaMes(fechaDelDia(fecha));
  const datoDel =
    fechas.length === 0
      ? null
      : fechas.length === 1
        ? `Dato del ${dia(fechas[0])}`
        : `Datos del ${dia(fechas[0])} al ${dia(fechas[fechas.length - 1])}`;

  return (
    <>
      <ListaRendimientos
        titulo={`Plazo fijo a ${DIAS_REFERENCIA} días`}
        aclaracion={consultado === null ? null : `Consultado ${formatearMomento(consultado)}`}
        opciones={opcionesPlazoFijo(bancos ?? [], MONTO_REFERENCIA, DIAS_REFERENCIA)}
        vacio={bancos ? "La fuente no informa tasas en este momento." : SIN_DATO}
      />
      <ListaRendimientos
        titulo="Cuentas y billeteras"
        aclaracion={datoDel}
        opciones={opcionesBilleteras(billeteras ?? [])}
        vacio={billeteras ? "No hay tasas actualizadas en la última semana." : SIN_DATO}
      />
      <p className="notaDetalle">
        Plazo fijo para {pesosEnteros.format(MONTO_REFERENCIA)}. Es información, no una recomendación. Fuente:
        ArgentinaDatos.
      </p>
    </>
  );
}
