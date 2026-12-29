import type { SeriePunto } from "../hooks/useHistorico";
import { fechaDelDia } from "./format";

export const INFLACION_URL = "https://api.argentinadatos.com/v1/finanzas/indices/inflacion";
export const UVA_URL = "https://api.argentinadatos.com/v1/finanzas/indices/uva";

/**
 * Primer mes de inflación que se usa. Antes la serie no es comparable: el INDEC
 * estuvo intervenido desde 2007, suspendió el índice en diciembre de 2015 y el
 * IPC nacional actual tiene base diciembre de 2016.
 */
export const INFLACION_DESDE = "2017-01";
/** Días de UVA que se guardan: el último año más los valores ya publicados a futuro. */
export const DIAS_UVA_A_GUARDAR = 450;

export function esSerie(datos: unknown): datos is SeriePunto[] {
  return (
    Array.isArray(datos) &&
    datos.length > 0 &&
    datos.every(
      (p: unknown) =>
        !!p &&
        typeof (p as SeriePunto).fecha === "string" &&
        typeof (p as SeriePunto).valor === "number" &&
        Number.isFinite((p as SeriePunto).valor)
    )
  );
}

/**
 * La serie hasta `hoy` inclusive. ArgentinaDatos publica la UVA con fechas
 * futuras (el valor de cada día se conoce por adelantado), así que el último
 * elemento no es el de hoy.
 */
export function hastaHoy(serie: SeriePunto[], hoy: string): SeriePunto[] {
  return serie.filter((p) => p.fecha <= hoy);
}

const mesYAnio = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" });

/** "2026-11-30" → "Noviembre de 2026": el mes al que corresponde el dato. */
export function mesDelDato(fecha: string): string {
  const texto = mesYAnio.format(fechaDelDia(fecha));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "2026-11-30" → número de mes corrido, para comparar meses sin mirar el día. */
const numeroDeMes = (fecha: string) => Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1;

/**
 * Compone los `cantidad` meses que terminan en el último de la serie, en %.
 * null si falta alguno: con un hueco el resultado sería menor que el real.
 */
function componer(serie: SeriePunto[], cantidad: number): number | null {
  const ultimo = serie.at(-1);
  if (!ultimo) return null;
  const porMes = new Map(serie.map((p) => [numeroDeMes(p.fecha), p.valor]));
  let factor = 1;
  for (let i = 0; i < cantidad; i++) {
    const valor = porMes.get(numeroDeMes(ultimo.fecha) - i);
    if (valor === undefined) return null;
    factor *= 1 + valor / 100;
  }
  return (factor - 1) * 100;
}

/**
 * Inflación acumulada desde un mes ("2025-01") hasta el último publicado: se
 * componen los meses siguientes al de origen. 0 si el origen es el último; null
 * si es posterior o falta algún mes en el medio.
 */
export function inflacionDesde(serie: SeriePunto[], mesOrigen: string): number | null {
  const ultimo = serie.at(-1);
  if (!ultimo) return null;
  const meses = numeroDeMes(ultimo.fecha) - numeroDeMes(mesOrigen);
  return meses < 0 ? null : componer(serie, meses);
}

/** Inflación de los últimos 12 meses, hasta el último dato. */
export function interanual(serie: SeriePunto[]): number | null {
  return componer(serie, 12);
}

/** Inflación desde enero del año del último dato. */
export function acumuladoDelAnio(serie: SeriePunto[]): number | null {
  const ultimo = serie.at(-1);
  return ultimo ? componer(serie, Number(ultimo.fecha.slice(5, 7))) : null;
}
