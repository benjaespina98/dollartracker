import type { CSSProperties, ReactNode } from "react";

interface Props {
  nombre: ReactNode;
  /** Línea chica bajo el nombre */
  detalle?: ReactNode;
  /** null si no hay nada que mostrar; ver `aviso` */
  valor: string | null;
  /** Bajo el valor, o en su lugar */
  aviso?: ReactNode;
  icon?: ReactNode;
  accent?: string;
}

/** Un resultado: qué es a la izquierda, cuánto da a la derecha. Va dentro de una lista `resultados`. */
export default function FilaResultado({ nombre, detalle, valor, aviso, icon, accent }: Props) {
  return (
    <li style={accent ? ({ "--accent": accent } as CSSProperties) : undefined}>
      {icon && <span className="quoteIcon">{icon}</span>}
      <span className="resultados__nombre">
        <span>{nombre}</span>
        {detalle && <small>{detalle}</small>}
      </span>
      <span className="resultados__valor">
        {valor !== null && <strong>{valor}</strong>}
        {aviso}
      </span>
    </li>
  );
}
