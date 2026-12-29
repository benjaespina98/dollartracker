import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import ControlSegmentado from "./ControlSegmentado";

const CALCULADORA = "Calculadora";

interface Props {
  /** Nombre de la tarjeta, para los lectores de pantalla */
  tarjeta: string;
  /** Cómo se llama la vista que no es la calculadora: "Histórico", "Tasas" */
  nombreDatos: string;
  calculadora: ReactNode;
  /** El resumen de la tarjeta y su detalle */
  children: ReactNode;
  vistaInicial?: string;
}

/** Los datos de una tarjeta abierta o su calculadora, nunca los dos a la vez. */
export default function VistasDetalle({ tarjeta, nombreDatos, calculadora, children, vistaInicial = nombreDatos }: Props) {
  const [vista, setVista] = useState(vistaInicial);
  const ref = useRef<HTMLDivElement>(null);

  // El popup está centrado: si una vista más corta lo achicara, las pestañas se
  // correrían bajo el dedo. Nunca baja del alto con el que se abrió.
  useLayoutEffect(() => {
    if (ref.current) ref.current.style.minHeight = `${ref.current.offsetHeight}px`;
  }, []);

  return (
    <div className="vistas" ref={ref}>
      <ControlSegmentado
        etiqueta={`Qué ver de ${tarjeta}`}
        opciones={[nombreDatos, CALCULADORA].map((v) => ({ valor: v, texto: v }))}
        valor={vista}
        onChange={setVista}
      />
      {vista === CALCULADORA ? calculadora : children}
    </div>
  );
}
