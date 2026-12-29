import { useState } from "react";
import type { SeriePunto } from "../hooks/useHistorico";
import { parsearMonto } from "../lib/conversion";
import { INFLACION_DESDE, inflacionDesde, mesDelDato } from "../lib/economia";
import { porcentaje } from "../lib/format";
import CampoMonto from "./CampoMonto";
import ShareButton from "./ShareButton";

const MESES = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("es-AR", { month: "long" }).format(new Date(2000, i, 15))
);
const dos = (n: number) => String(n).padStart(2, "0");

const enteros = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const conCentavos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

/** "Noviembre de 2026" en medio de una frase va en minúscula. */
const enFrase = (fecha: string) => mesDelDato(fecha).toLowerCase();

interface Props {
  serie: SeriePunto[];
  montoInicial?: string;
  /** "2025-01"; sin esto, el mismo mes del año anterior al último dato */
  origenInicial?: string;
}

/** Cuánto es hoy (al último dato de inflación) un monto de un mes anterior. */
export default function CalculadoraInflacion({ serie, montoInicial = "100.000", origenInicial }: Props) {
  const primero = serie[0].fecha.slice(0, 7);
  const desde = primero > INFLACION_DESDE ? primero : INFLACION_DESDE;
  const ultimaFecha = serie[serie.length - 1].fecha;
  const hasta = ultimaFecha.slice(0, 7);
  const enRango = (mes: string) => (mes < desde ? desde : mes > hasta ? hasta : mes);

  const [texto, setTexto] = useState(montoInicial);
  const [elegido, setElegido] = useState(
    origenInicial ?? `${Number(hasta.slice(0, 4)) - 1}-${hasta.slice(5)}`
  );
  const origen = enRango(elegido);
  const anio = origen.slice(0, 4);
  const mes = origen.slice(5);
  const anios = Array.from(
    { length: Number(hasta.slice(0, 4)) - Number(desde.slice(0, 4)) + 1 },
    (_, i) => String(Number(hasta.slice(0, 4)) - i)
  );

  const monto = parsearMonto(texto);
  const variacion = inflacionDesde(serie, origen);
  const equivalente = monto !== null && variacion !== null ? monto * (1 + variacion / 100) : null;
  // Sin centavos, salvo que redondear cambie el sentido: montos con decimales o muy chicos
  const formato = monto !== null && (monto < 100 || !Number.isInteger(monto)) ? conCentavos : enteros;
  const frase =
    equivalente !== null
      ? `${formato.format(monto!)} de ${enFrase(`${origen}-15`)} equivalen a ${formato.format(equivalente)} en ${enFrase(ultimaFecha)}`
      : null;

  return (
    <div className="calculadora">
      <CampoMonto simbolo="$" texto={texto} onChange={setTexto} etiqueta="Monto en pesos que querés actualizar" />

      <fieldset className="calculadora__origen">
        <legend>¿De cuándo es ese monto?</legend>
        <select aria-label="Mes" value={mes} onChange={(e) => setElegido(`${anio}-${e.target.value}`)}>
          {MESES.map((nombre, i) => {
            const valor = dos(i + 1);
            const fuera = `${anio}-${valor}` < desde || `${anio}-${valor}` > hasta;
            return (
              <option key={valor} value={valor} disabled={fuera}>
                {nombre.charAt(0).toUpperCase() + nombre.slice(1)}
              </option>
            );
          })}
        </select>
        <select aria-label="Año" value={anio} onChange={(e) => setElegido(`${e.target.value}-${mes}`)}>
          {anios.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </fieldset>

      <div role="status">
        {frase ? (
          <div className="calculadora__resultado">
            <p>
              <span className="visuallyHidden">{frase}.</span>
              <span aria-hidden="true">
                {formato.format(monto!)} de {enFrase(`${origen}-15`)} equivalen a
                <strong>{formato.format(equivalente!)}</strong>
                en {enFrase(ultimaFecha)}
              </span>
              <span className="calculadora__variacion">Inflación del período: {porcentaje(variacion!, 1)}</span>
            </p>
            <ShareButton
              texto={`${frase} (inflación del INDEC) — DollarTracker`}
              label="Compartir el resultado"
              conTexto
            />
          </div>
        ) : (
          <p className="calculadora__aviso">
            {variacion === null ? "Falta el dato de algún mes de ese período: no se puede calcular." : "Escribí un monto."}
          </p>
        )}
      </div>

      <p className="calculadora__nota">
        Acumula la inflación desde el mes siguiente al de origen hasta {enFrase(ultimaFecha)}. Es una referencia, con datos
        del INDEC desde 2017.
      </p>
    </div>
  );
}
