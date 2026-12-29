import { useState } from "react";
import { porcentaje, textoTope } from "../lib/format";
import type { Opcion } from "../lib/rendimientos";

const VISIBLES = 5;

interface Props {
  titulo: string;
  /** De cuándo es el dato, o a qué caso corresponde */
  aclaracion: string | null;
  opciones: Opcion[];
  /** Qué decir si no hay ninguna */
  vacio: string;
  /** Lo ganado con cada una; sin esto se muestra la tasa */
  ganado?: (opcion: Opcion) => string;
}

/** Un grupo de alternativas, de la tasa más alta a la más baja. */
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
        <p className="calculadora__aviso">{vacio}</p>
      ) : (
        <ol>
          {visibles.map((o) => {
            const tasa = `${porcentaje(o.tea * 100, 1)} TEA`;
            // Muchas condiciones ya dicen el tope con el mismo número
            const tope = o.tope !== null && !o.notas.some((n) => n.includes(o.tope!.toLocaleString("es-AR"))) ? o.tope : null;
            const notas = [...(ganado ? [tasa] : []), ...(tope !== null ? [`Rinde ${textoTope(tope)}`] : []), ...o.notas];
            return (
              <li key={o.id}>
                <span className="listaTasas__nombre">
                  {o.nombre}
                  {notas.length > 0 && <small>{notas.join(" · ")}</small>}
                </span>
                <strong>{ganado ? ganado(o) : tasa}</strong>
              </li>
            );
          })}
        </ol>
      )}
      {opciones.length > VISIBLES && (
        <button type="button" className="rangoBtn" aria-expanded={todas} onClick={() => setTodas((v) => !v)}>
          {todas ? "Ver menos" : `Ver las ${opciones.length}`}
        </button>
      )}
    </section>
  );
}
