import type { SeriePunto } from "../hooks/useHistorico";
import { mesDelDato } from "../lib/economia";
import { porcentaje } from "../lib/format";

interface Props {
  serie: SeriePunto[];
  /** Cuántos meses se muestran, contando desde el último */
  meses?: number;
  /** Barra destacada; sin esto es la última, el dato vigente */
  activo?: number;
  /** Cuando el valor ya se lee al lado (fila, detalle), el gráfico no se anuncia */
  decorativa?: boolean;
}

/** Serie mensual en barras. */
export default function BarrasMensuales({ serie, meses = 12, activo, decorativa = false }: Props) {
  const visibles = serie.slice(-meses);
  if (visibles.length < 2) return null;

  const maximo = Math.max(...visibles.map((m) => m.valor));
  const describir = (m: SeriePunto) => `${mesDelDato(m.fecha)}: ${porcentaje(m.valor, 1)}`;
  const destacada = activo ?? visibles.length - 1;

  return (
    <div
      className={`barrasMes ${visibles.length > 12 ? "barrasMes--densas" : ""}`}
      {...(decorativa
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": `Últimos ${visibles.length} meses. ${visibles.map(describir).join("; ")}` })}
    >
      {visibles.map((m, i) => (
        <span
          key={m.fecha}
          className={`barrasMes__mes ${i === destacada ? "barrasMes__mes--activo" : ""}`}
          title={decorativa ? undefined : describir(m)}
        >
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
