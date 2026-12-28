import type { SeriePunto } from "../hooks/useHistorico";
import { fechaDelDia } from "./format";

export const INFLACION_URL = "https://api.argentinadatos.com/v1/finanzas/indices/inflacion";
export const UVA_URL = "https://api.argentinadatos.com/v1/finanzas/indices/uva";

/** Meses de inflación que se guardan: el último año y el mismo mes del anterior. */
export const MESES_A_GUARDAR = 13;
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
