import type { SeriePunto } from "../hooks/useHistorico";
import { mesDelDato } from "../lib/economia";
import { porcentaje } from "../lib/format";

/** Último año de una serie mensual, en barras; la última (el dato vigente) va destacada. */
export default function BarrasMensuales({ serie }: { serie: SeriePunto[] }) {
  const meses = serie.slice(-12);
  if (meses.length < 2) return null;

  const maximo = Math.max(...meses.map((m) => m.valor));
  const describir = (m: SeriePunto) => `${mesDelDato(m.fecha)}: ${porcentaje(m.valor, 1)}`;

  return (
    <div className="barrasMes" role="img" aria-label={`Últimos ${meses.length} meses. ${meses.map(describir).join("; ")}`}>
      {meses.map((m) => (
        <span key={m.fecha} className="barrasMes__mes" title={describir(m)}>
          {/* Un mes con deflación queda con la barra mínima: el valor exacto está en el título */}
          <span
            className="barrasMes__barra"
            style={{ height: `${maximo > 0 ? Math.max((m.valor / maximo) * 100, 4) : 4}%` }}
          />
        </span>
      ))}
    </div>
  );
}
