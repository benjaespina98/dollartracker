import type { ChangeEvent } from "react";
import { formatearEnVivo } from "../lib/conversion";

interface Props {
  simbolo: string;
  texto: string;
  onChange: (texto: string) => void;
  etiqueta: string;
  autoFocus?: boolean;
}

/** Monto grande con teclado numérico y separador de miles mientras se escribe. */
export default function CampoMonto({ simbolo, texto, onChange, etiqueta, autoFocus }: Props) {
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
    onChange(formateado.texto);
  }

  return (
    <div className="conversor__campo">
      <span className="conversor__simbolo" aria-hidden="true">
        {simbolo}
      </span>
      <input
        className="conversor__monto"
        autoFocus={autoFocus}
        value={texto}
        onChange={alEscribir}
        inputMode="decimal"
        type="text"
        autoComplete="off"
        placeholder="0"
        aria-label={etiqueta}
      />
      {texto !== "" && (
        <button type="button" className="conversor__boton" onClick={() => onChange("")} aria-label="Borrar el monto">
          ✕
        </button>
      )}
    </div>
  );
}
