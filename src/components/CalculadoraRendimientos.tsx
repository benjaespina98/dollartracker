import { useState } from "react";
import { parsearMonto } from "../lib/conversion";
import { pesos, pesosEnteros } from "../lib/format";
import {
  DIAS_REFERENCIA,
  ganancia,
  opcionesBilleteras,
  opcionesPlazoFijo,
  type Billetera,
  type Opcion,
  type PlazoFijo,
} from "../lib/rendimientos";
import CampoMonto from "./CampoMonto";
import ControlSegmentado from "./ControlSegmentado";
import ListaRendimientos from "./ListaRendimientos";

/** Los plazos para los que más bancos publican tasa. A 180 días casi ninguno de los grandes la informa. */
const PLAZOS = [30, 60, 90, 365].map((dias) => ({ valor: dias, texto: `${dias} días` }));
const SIN_DATO = "No se pudo obtener el dato.";

interface Props {
  bancos: PlazoFijo[] | null;
  billeteras: Billetera[] | null;
  montoInicial?: string;
  diasIniciales?: number;
}

/** Cuánto se gana con un monto y un plazo en cada alternativa. */
export default function CalculadoraRendimientos({
  bancos,
  billeteras,
  montoInicial = "100.000",
  diasIniciales = DIAS_REFERENCIA,
}: Props) {
  const [texto, setTexto] = useState(montoInicial);
  const [dias, setDias] = useState(diasIniciales);
  const monto = parsearMonto(texto);

  function grupos(montoElegido: number) {
    const ganado = (o: Opcion) => {
      const valor = ganancia(o, montoElegido, dias);
      // Con montos chicos los centavos son casi todo el resultado
      return `+${(valor < 100 ? pesos : pesosEnteros).format(valor)}`;
    };
    // Por ganancia y no por tasa: con un tope, la tasa más alta puede dejar menos
    const porGanancia = (a: Opcion, b: Opcion) => ganancia(b, montoElegido, dias) - ganancia(a, montoElegido, dias);
    return (
      <>
        <ListaRendimientos
          titulo={`Plazo fijo a ${dias} días`}
          opciones={opcionesPlazoFijo(bancos ?? [], montoElegido, dias)}
          vacio={bancos ? `Ningún banco de la fuente informa una tasa a ${dias} días para ese monto.` : SIN_DATO}
          ganado={ganado}
        />
        <ListaRendimientos
          titulo={`Cuentas y billeteras, ${dias} días`}
          opciones={opcionesBilleteras(billeteras ?? [], { monto: montoElegido, dias }).sort(porGanancia)}
          vacio={billeteras ? "No hay tasas actualizadas para ese monto y plazo." : SIN_DATO}
          ganado={ganado}
        />
      </>
    );
  }

  return (
    <div className="calculadora">
      <div className="conversor__entrada">
        <CampoMonto simbolo="$" texto={texto} onChange={setTexto} etiqueta="Monto en pesos" />
        <ControlSegmentado etiqueta="Plazo" opciones={PLAZOS} valor={dias} onChange={setDias} />
      </div>

      {monto === null ? (
        <p className="resultados__vacio" role="status">
          Escribí un monto y compará cuánto se gana con cada opción.
        </p>
      ) : (
        grupos(monto)
      )}

      <p className="notaDetalle">
        Ganancia estimada, si la tasa no cambia. Con tope, se calcula hasta ahí. Fuente: ArgentinaDatos.
      </p>
    </div>
  );
}
