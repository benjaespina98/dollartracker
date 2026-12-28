/** Explica por qué las cotizaciones no se mueven; sin feriado no ocupa lugar. */
export default function AvisoFeriado({ nombre }: { nombre: string | null }) {
  if (!nombre) return null;

  return (
    <p className="avisoFeriado">
      <strong>Hoy es feriado: {nombre}.</strong> Sin actividad bancaria, las cotizaciones pueden no moverse (el dólar
      cripto opera igual).
    </p>
  );
}
