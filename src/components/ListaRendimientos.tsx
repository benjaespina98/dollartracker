import { useState } from "react";
import { porcentaje, textoTope } from "../lib/format";
import type { Opcion } from "../lib/rendimientos";
import FilaResultado from "./FilaResultado";

const VISIBLES = 3;

interface Props {
  titulo: string;
  /** De cuándo es el dato */
  aclaracion?: string | null;
  opciones: Opcion[];
  /** Qué decir si no hay ninguna */
  vacio: string;
  /** Lo ganado con cada una; sin esto se muestra la tasa */
  ganado?: (opcion: Opcion) => string;
}

/** Un grupo de alternativas, en el orden en que llegan. */
export default function ListaRendimientos({ titulo, aclaracion, opciones, vacio, ganado }: Props) {
  const [todas, setTodas] = useState(false);
  const visibles = todas ? opciones : opciones.slice(0, VISIBLES);

  return (
    <section className="listaTasas">
      <h4 className="listaTasas__titulo">
        {titulo}
        {aclaracion && <span>{aclaracion}</span>}
      </h4>
      {opciones.length === 0 ? (
        <p className="resultados__vacio">{vacio}</p>
      ) : (
        <ol className="resultados">
          {visibles.map((o) => {
            const tasa = `${porcentaje(o.tea * 100, 1)} TEA`;
            // Muchas condiciones ya dicen el tope con el mismo número
            const tope = o.tope !== null && !o.notas.some((n) => n.includes(o.tope!.toLocaleString("es-AR"))) ? o.tope : null;
            const notas = [...(ganado ? [tasa] : []), ...(tope !== null ? [`Rinde ${textoTope(tope)}`] : []), ...o.notas];
            return (
              <FilaResultado key={o.id} nombre={o.nombre} detalle={notas.join(" · ")} valor={ganado ? ganado(o) : tasa} />
            );
          })}
        </ol>
      )}
      {opciones.length > VISIBLES && (
        <button
          type="button"
          className="shareChip shareChip--neutral accionResultado"
          aria-expanded={todas}
          onClick={() => setTodas((v) => !v)}
        >
          {todas ? "Ver menos" : `Ver todas (${opciones.length})`}
          <span className="visuallyHidden">: {titulo}</span>
        </button>
      )}
    </section>
  );
}
