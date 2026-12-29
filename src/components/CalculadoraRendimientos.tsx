import { useState } from "react";
import { parsearMonto } from "../lib/conversion";
import { pesos, pesosEnteros } from "../lib/format";
import {
  DIAS_MAXIMO,
  DIAS_REFERENCIA,
  ganancia,
  opcionesBilleteras,
  opcionesPlazoFijo,
  type Billetera,
  type Opcion,
  type PlazoFijo,
} from "../lib/rendimientos";
import CampoMonto from "./CampoMonto";
import ListaRendimientos from "./ListaRendimientos";

/** Los plazos para los que más bancos publican tasa. */
const PLAZOS = [30, 60, 90, 365];
const SIN_DATO = "No se pudo obtener el dato.";

interface Props {
  bancos: PlazoFijo[] | null;
  billeteras: Billetera[] | null;
  montoInicial?: string;
  diasIniciales?: string;
}

/** Cuánto se gana con un monto y un plazo en cada alternativa. */
export default function CalculadoraRendimientos({
  bancos,
  billeteras,
  montoInicial = "100.000",
  diasIniciales = String(DIAS_REFERENCIA),
}: Props) {
  const [texto, setTexto] = useState(montoInicial);
  const [textoDias, setTextoDias] = useState(diasIniciales);

  const monto = parsearMonto(texto);
  const dias = Number(textoDias);
  const diasValidos = dias >= 1 && dias <= DIAS_MAXIMO;
  const plazo = dias === 1 ? "1 día" : `${dias} días`;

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
          titulo={`Plazo fijo a ${plazo}`}
          aclaracion={null}
          opciones={opcionesPlazoFijo(bancos ?? [], montoElegido, dias)}
          vacio={bancos ? `Ningún banco de la fuente informa una tasa a ${plazo} para ese monto.` : SIN_DATO}
          ganado={ganado}
        />
        <ListaRendimientos
          titulo={`Cuentas y billeteras, ${plazo}`}
          aclaracion={null}
          opciones={opcionesBilleteras(billeteras ?? [], { monto: montoElegido, dias }).sort(porGanancia)}
          vacio={billeteras ? "No hay tasas actualizadas para ese monto y plazo." : SIN_DATO}
          ganado={ganado}
        />
      </>
    );
  }

  return (
    <div className="calculadora">
      <CampoMonto simbolo="$" texto={texto} onChange={setTexto} etiqueta="Monto en pesos" />

      <fieldset className="calculadora__plazo">
        <legend>¿Cuántos días?</legend>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`Días, de 1 a ${DIAS_MAXIMO}`}
          aria-invalid={!diasValidos}
          value={textoDias}
          onChange={(e) => setTextoDias(e.target.value.replace(/\D/g, "").slice(0, 3))}
        />
        {PLAZOS.map((p) => (
          <button
            key={p}
            type="button"
            className={`rangoBtn ${p === dias ? "rangoBtn--activo" : ""}`}
            aria-label={`${p} días`}
            aria-pressed={p === dias}
            onClick={() => setTextoDias(String(p))}
          >
            {p}
          </button>
        ))}
      </fieldset>

      {monto === null || !diasValidos ? (
        <p className="calculadora__aviso" role="status">
          {monto === null ? "Escribí un monto." : `Escribí un plazo de 1 a ${DIAS_MAXIMO} días.`}
        </p>
      ) : (
        grupos(monto)
      )}

      <p className="calculadora__nota">
        Ganancia estimada en pesos, sin contar el monto inicial. En las billeteras supone que la tasa no cambia y que lo
        ganado queda en la cuenta; si hay un tope, calcula solo hasta ahí. Del plazo fijo aparecen los bancos que
        informan una tasa para ese plazo. Fuente: ArgentinaDatos.
      </p>
    </div>
  );
}
