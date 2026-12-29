import { useState, type ChangeEvent, type CSSProperties, type ReactNode } from "react";
import {
  convertir,
  formatearEnVivo,
  formatearMoneda,
  MONEDAS_ORIGEN,
  parsearMonto,
  type MonedaOrigen,
} from "../lib/conversion";
import { pesos } from "../lib/format";
import type { Cotizacion } from "../types";
import { OfflineTag } from "./CardMeta";
import type { CardStatus } from "./CardShell";
import { IconSwap } from "./icons";

export interface OpcionConversor {
  key: string;
  nombre: string;
  icon: ReactNode;
  accent: string;
  /** Moneda que cotiza esta casa; se sabe aunque todavía no haya llegado el dato */
  moneda: MonedaOrigen;
  data: Cotizacion | null;
  status: CardStatus;
  savedAt: number | null;
}

const PESOS = MONEDAS_ORIGEN[0];
const DIVISAS = MONEDAS_ORIGEN.slice(1);
const plural = (nombre: string) => nombre.charAt(0).toUpperCase() + nombre.slice(1);

interface Props {
  opciones: OpcionConversor[];
  montoInicial?: string;
}

/** Conversor: un monto, un sentido y lo que da en cada cotización, ordenado. */
export default function Conversor({ opciones, montoInicial = "" }: Props) {
  const [texto, setTexto] = useState(montoInicial);
  const [divisa, setDivisa] = useState<MonedaOrigen>("USD");
  const [desdePesos, setDesdePesos] = useState(true);

  const extranjera = DIVISAS.find((m) => m.codigo === divisa) ?? DIVISAS[0];
  const [origen, destino] = desdePesos ? [PESOS, extranjera] : [extranjera, PESOS];
  const monto = parsearMonto(texto);

  const resultados = opciones
    .filter((o) => o.moneda === divisa)
    .map((o) => ({
      ...o,
      conversion:
        o.data && monto !== null ? convertir(monto, origen.codigo, o.moneda, o.data.compra, o.data.venta) : null,
    }))
    // De mayor a menor; lo que no tiene dato queda al final
    .sort((a, b) => (b.conversion?.valor ?? -1) - (a.conversion?.valor ?? -1));

  function alEscribir(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    let valor = input.value;
    const cursor = input.selectionStart ?? valor.length;
    // Algunos teclados numéricos solo ofrecen el punto: tipeado, es la coma decimal
    if ((e.nativeEvent as InputEvent).data === ".") {
      valor = `${valor.slice(0, cursor - 1)},${valor.slice(cursor)}`;
    }
    const formateado = formatearEnVivo(valor, cursor);
    input.value = formateado.texto;
    input.setSelectionRange(formateado.cursor, formateado.cursor);
    setTexto(formateado.texto);
  }

  return (
    <div className="conversor">
      <div className="conversor__entrada">
        <div className="conversor__sentido">
          <p>
            De <strong>{origen.nombre}</strong> a <strong>{destino.nombre}</strong>
          </p>
          <button
            type="button"
            className="conversor__boton"
            onClick={() => setDesdePesos((v) => !v)}
            aria-label={`Invertir: convertir de ${destino.nombre} a ${origen.nombre}`}
            title="Invertir el sentido"
          >
            <IconSwap width={18} height={18} />
          </button>
        </div>

        <div className="conversor__campo">
          <span className="conversor__simbolo" aria-hidden="true">
            {origen.simbolo}
          </span>
          <input
            className="conversor__monto"
            autoFocus
            value={texto}
            onChange={alEscribir}
            inputMode="decimal"
            type="text"
            autoComplete="off"
            placeholder="0"
            aria-label={`Monto en ${origen.nombre} a convertir`}
          />
          {texto !== "" && (
            <button type="button" className="conversor__boton" onClick={() => setTexto("")} aria-label="Borrar el monto">
              ✕
            </button>
          )}
        </div>

        <div className="monedaTabs" role="group" aria-label="Moneda extranjera">
          {DIVISAS.map(({ codigo, nombre }) => (
            <button
              key={codigo}
              type="button"
              className={`monedaTab ${codigo === divisa ? "monedaTab--activa" : ""}`}
              onClick={() => setDivisa(codigo)}
              aria-pressed={codigo === divisa}
            >
              {plural(nombre)}
            </button>
          ))}
        </div>
      </div>

      <div className="conversor__salida">
        <p className="visuallyHidden" role="status">
          {monto !== null ? `Resultados en ${destino.nombre}, de mayor a menor` : ""}
        </p>
        {monto === null ? (
          <p className="conversor__vacio">Escribí un monto y compará cuánto da en cada cotización.</p>
        ) : (
          <ul className="conversor__resultados">
            {resultados.map((r) => (
              <li key={r.key} style={{ "--accent": r.accent } as CSSProperties}>
                <span className="quoteIcon">{r.icon}</span>
                <span className="conversor__casa">
                  <span>{r.nombre}</span>
                  {r.conversion && (
                    <small>
                      a {pesos.format(r.conversion.tasa)} ({r.conversion.punta})
                    </small>
                  )}
                </span>
                <span className="conversor__valor">
                  {r.conversion ? (
                    <strong>{formatearMoneda(r.conversion.valor, r.conversion.moneda)}</strong>
                  ) : (
                    <small>{r.status === "loading" ? "Cargando…" : "Sin dato"}</small>
                  )}
                  {r.status === "stale" && (
                    <OfflineTag
                      title="No se pudo actualizar; se usa la última cotización guardada en este dispositivo"
                      savedAt={r.savedAt}
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
