import type { SeriePunto } from "../hooks/useHistorico";
import type { ResourceEntry } from "../hooks/useResource";
import type { Cotizacion } from "../types";

/** Código del BCRA para cada metal; las dos cotizaciones son por onza troy */
export type CodigoMetal = "XAU" | "XAG";

const DIA_MS = 24 * 60 * 60 * 1000;
// Un año y un mes de margen, para el período más largo del gráfico.
const DIAS_A_PEDIR = 400;

/** El BCRA pide las dos fechas, y rechaza una posterior a hoy. */
export function metalUrl(codigo: CodigoMetal, hoy: string): string {
  const desde = new Date(Date.parse(hoy) - DIAS_A_PEDIR * DIA_MS).toISOString().slice(0, 10);
  return `https://api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones/${codigo}?fechadesde=${desde}&fechahasta=${hoy}`;
}

interface RespuestaBcra {
  results: { fecha: string; detalle: { codigoMoneda: string; tipoPase: number }[] }[];
}

export function esRespuestaBcra(datos: unknown): datos is RespuestaBcra {
  const results = (datos as RespuestaBcra | null)?.results;
  return (
    Array.isArray(results) &&
    results.every(
      (dia) =>
        typeof dia?.fecha === "string" &&
        Array.isArray(dia.detalle) &&
        dia.detalle.every((d) => typeof d?.codigoMoneda === "string" && typeof d.tipoPase === "number")
    )
  );
}

/**
 * Dólares por onza (`tipoPase`), del día más viejo al más nuevo: el BCRA los
 * manda al revés. Falla si no queda ningún valor, para que se use lo guardado
 * en vez de pisarlo con una lista vacía.
 */
export function aSerieMetal({ results }: RespuestaBcra, codigo: CodigoMetal): SeriePunto[] {
  const serie = results
    .flatMap(({ fecha, detalle }) => {
      const valor = detalle.find((d) => d.codigoMoneda === codigo)?.tipoPase ?? 0;
      return valor > 0 ? [{ fecha, valor }] : [];
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (serie.length === 0) throw new Error(`el BCRA no devolvió valores de ${codigo}`);
  return serie;
}

// El MEP se pide cada 5 minutos: si lo último que llegó tiene más de una hora,
// la fuente está fallando o no hay conexión.
const MEP_GUARDADO_MAX_MS = 60 * 60 * 1000;
// Alcanza para el fin de semana largo más largo, en el que no hay datos nuevos.
const DATO_MAX_MS = 7 * DIA_MS;

/** La onza en pesos al MEP venta; null si falta alguno de los dos datos o quedó viejo. */
export function onzaEnPesos(
  onza: SeriePunto | null,
  mep: ResourceEntry<Cotizacion> | undefined,
  ahora: number = Date.now()
): number | null {
  if (!onza || !mep?.data || mep.savedAt === null || !(mep.data.venta > 0)) return null;
  const vigente =
    ahora - mep.savedAt <= MEP_GUARDADO_MAX_MS &&
    ahora - Date.parse(mep.data.fechaActualizacion) <= DATO_MAX_MS &&
    ahora - Date.parse(onza.fecha) <= DATO_MAX_MS;
  return vigente ? onza.valor * mep.data.venta : null;
}
