interface Props<T extends string | number> {
  /** Qué se elige, para los lectores de pantalla */
  etiqueta: string;
  opciones: readonly { valor: T; texto: string }[];
  valor: T;
  onChange: (valor: T) => void;
}

/** Una sola pista con la opción activa como "píldora", sin color de acento. */
export default function ControlSegmentado<T extends string | number>({ etiqueta, opciones, valor, onChange }: Props<T>) {
  return (
    <div className="segmentado" role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          className={`segmentado__opcion ${o.valor === valor ? "segmentado__opcion--activa" : ""}`}
          onClick={() => onChange(o.valor)}
          aria-pressed={o.valor === valor}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}
