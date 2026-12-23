// Los elementos de la fila inferior de las tarjetas. Estaban escritos a
// mano en cada una, con umbrales y clases repetidos.
import { formatearHaceTiempo, formatearMomento, porcentaje } from "../lib/format";

interface VariacionProps {
  /** Signo del cambio: define color y flecha */
  valor: number;
  /** Ya formateado ("1,24%", "12 pb") */
  texto: string;
  title: string;
}

// El umbral evita que un redondeo de 0,0004% se pinte de verde.
const PLANO = 0.001;

export function Variacion({ valor, texto, title }: VariacionProps) {
  const tono = valor > PLANO ? "up" : valor < -PLANO ? "down" : "flat";
  const flecha = tono === "up" ? "▲" : tono === "down" ? "▼" : "●";

  return (
    <span className={`quoteVariation ${tono}`} title={title}>
      <span aria-hidden="true">{flecha}</span> {texto}
    </span>
  );
}

interface HoraProps {
  texto: string;
  title: string;
}

// Antes decía "Actualizado a las 12:30 hs" en cada una de las 16 tarjetas.
// El reloj dice lo mismo ocupando un cuarto del ancho. La etiqueta "Dato" era
// solo para lectores de pantalla: a simple vista quedaba una hora pelada, sin
// forma de saber si era "la última vez que mi app consultó" o "cuándo publicó
// este valor la fuente" (es esto último). Ahora se ve, aunque sea chica.
export function HoraDato({ texto, title }: HoraProps) {
  return (
    <span className="quoteUpdated" title={title}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M12 7.5V12l3 2" />
      </svg>
      <span className="quoteUpdated__label">Dato</span>
      {texto}
    </span>
  );
}

interface OfflineTagProps {
  title: string;
  /** Date.now() del guardado en el cache local; null si nunca se guardó nada */
  savedAt?: number | null;
}

// El texto muestra la hora exacta del último guardado; el "hace X" va en el
// tooltip, donde ya no compite por el poco ancho de la tarjeta.
export function OfflineTag({ title, savedAt }: OfflineTagProps) {
  const conMomento = savedAt != null;
  return (
    <span className="offlineTag" title={conMomento ? `${title} (guardado ${formatearHaceTiempo(savedAt)})` : title}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M2 2l20 20" />
        <path
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          d="M5 12.5a10 10 0 0 1 4-2.4M15.4 10.4a10 10 0 0 1 3.6 2.1M8.5 16a5.5 5.5 0 0 1 7 0"
        />
        <circle cx="12" cy="19.5" r="1.2" fill="currentColor" />
      </svg>
      Sin conexión{conMomento && ` · ${formatearMomento(savedAt)}`}
    </span>
  );
}

interface BrechaProps {
  /** % de diferencia contra el dólar oficial */
  valor: number;
  title: string;
}

// Brecha cambiaria: cuánto más caro sale este dólar que el oficial. A
// diferencia de Variacion, no es "buena" o "mala" noticia según el signo (la
// brecha casi siempre es positiva), así que va en un tono neutro propio en
// vez del verde/rojo de una suba o baja.
export function BrechaBadge({ valor, title }: BrechaProps) {
  return (
    <span className="brechaTag" title={title}>
      Brecha {valor > 0 ? "+" : ""}
      {porcentaje(valor, 1)}
    </span>
  );
}
