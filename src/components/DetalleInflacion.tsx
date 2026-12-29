import { useState, type KeyboardEvent } from "react";
import type { SeriePunto } from "../hooks/useHistorico";
import { useTocarGrafico } from "../hooks/useTocarGrafico";
import { mesDelDato } from "../lib/economia";
import { porcentaje } from "../lib/format";
import BarrasMensuales from "./BarrasMensuales";
import CalculadoraInflacion from "./CalculadoraInflacion";

const PERIODOS = [
  { meses: 12, label: "12 meses" },
  { meses: 36, label: "3 años" },
  { meses: 60, label: "5 años" },
];

/** Barras, lectura de un mes y período. */
function HistoricoInflacion({ serie }: { serie: SeriePunto[] }) {
  const [meses, setMeses] = useState(12);
  const visibles = serie.slice(-meses);
  const ultimo = visibles.length - 1;
  const { ref, indice, setIndice } = useTocarGrafico(visibles.length, { barras: true });
  const activo = Math.min(indice ?? ultimo, ultimo);
  const punto = visibles[activo];
  const lectura = `${mesDelDato(punto.fecha)}: ${porcentaje(punto.valor, 1)}`;
  const valores = visibles.map((p) => p.valor);

  function alTeclear(e: KeyboardEvent) {
    const destino = {
      ArrowLeft: activo - 1,
      ArrowDown: activo - 1,
      ArrowRight: activo + 1,
      ArrowUp: activo + 1,
      PageDown: activo - 12,
      PageUp: activo + 12,
      Home: 0,
      End: ultimo,
    }[e.key];
    if (destino === undefined) return;
    e.preventDefault();
    setIndice(Math.min(ultimo, Math.max(0, destino)));
  }

  return (
    <div className="historico">
      <p className="historico__lectura" aria-hidden="true">
        <span>{mesDelDato(punto.fecha)}</span>
        <strong>{porcentaje(punto.valor, 1)}</strong>
      </p>

      {/* Un control deslizante: se recorre mes a mes con las flechas y el lector
          de pantalla anuncia mes y valor. */}
      <div
        className="historico__chart historico__barras"
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Mes del gráfico"
        aria-valuemin={1}
        aria-valuemax={visibles.length}
        aria-valuenow={activo + 1}
        aria-valuetext={lectura}
        onKeyDown={alTeclear}
      >
        <BarrasMensuales serie={visibles} meses={meses} activo={activo} decorativa />
      </div>

      <div className="historico__extremos">
        <span>mín {porcentaje(Math.min(...valores), 1)}</span>
        <span>máx {porcentaje(Math.max(...valores), 1)}</span>
      </div>

      <div className="historico__fechas">
        <span>{mesDelDato(visibles[0].fecha)}</span>
        <span>{mesDelDato(visibles[ultimo].fecha)}</span>
      </div>

      <div className="historico__rangos" role="group" aria-label="Período del gráfico">
        {PERIODOS.map((p) => (
          <button
            key={p.meses}
            type="button"
            className={`rangoBtn ${meses === p.meses ? "rangoBtn--activo" : ""}`}
            onClick={() => {
              setMeses(p.meses);
              setIndice(null);
            }}
            aria-pressed={meses === p.meses}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const VISTAS = ["Histórico", "Calculadora"];

/** Lo que muestra la tarjeta de inflación abierta. */
export default function DetalleInflacion({ serie }: { serie: SeriePunto[] }) {
  const [vista, setVista] = useState(VISTAS[0]);

  return (
    <div className="detalleInflacion">
      <div className="monedaTabs" role="group" aria-label="Qué ver de la inflación">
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
      {/* Cada vista se monta aparte: el gráfico engancha sus gestos al aparecer */}
      {vista === VISTAS[0] ? <HistoricoInflacion serie={serie} /> : <CalculadoraInflacion serie={serie} />}
    </div>
  );
}
