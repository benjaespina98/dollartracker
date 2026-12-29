import { useState } from "react";
import { fechaDelDia, formatearDiaMes, formatearMomento, pesosEnteros } from "../lib/format";
import {
  DIAS_REFERENCIA,
  MONTO_REFERENCIA,
  opcionesBilleteras,
  opcionesPlazoFijo,
  type Billetera,
  type PlazoFijo,
} from "../lib/rendimientos";
import CalculadoraRendimientos from "./CalculadoraRendimientos";
import ListaRendimientos from "./ListaRendimientos";

interface Props {
  /** null si esa serie no llegó y tampoco había una guardada */
  bancos: PlazoFijo[] | null;
  billeteras: Billetera[] | null;
  /** Cuándo se consultó el plazo fijo: la fuente no informa la fecha de esas tasas */
  consultado: number | null;
}

const VISTAS = ["Tasas", "Calculadora"];
const SIN_DATO = "No se pudo obtener el dato.";

function Tasas({ bancos, billeteras, consultado }: Props) {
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
      <p className="calculadora__nota">
        TEA: lo que rinde en un año si se reinvierte lo ganado. Plazo fijo para {pesosEnteros.format(MONTO_REFERENCIA)},
        en pesos. Es información, no una recomendación. Fuente: ArgentinaDatos.
      </p>
    </>
  );
}

/** Lo que muestra la tarjeta de rendimientos abierta. */
export default function DetalleRendimientos(props: Props) {
  const [vista, setVista] = useState(VISTAS[0]);

  return (
    <div className="detalleInflacion">
      <div className="monedaTabs" role="group" aria-label="Qué ver de los rendimientos">
        {VISTAS.map((v) => (
          <button
            key={v}
            type="button"
            className={`monedaTab ${v === vista ? "monedaTab--activa" : ""}`}
            onClick={() => setVista(v)}
            aria-pressed={v === vista}
          >
            {v}
          </button>
        ))}
      </div>
      {vista === VISTAS[0] ? (
        <Tasas {...props} />
      ) : (
        <CalculadoraRendimientos bancos={props.bancos} billeteras={props.billeteras} />
      )}
    </div>
  );
}
