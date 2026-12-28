import { ErrorHttp, pedirJson } from "./http";

export interface Feriado {
  fecha: string;
  nombre: string;
}

const BASE = "https://api.argentinadatos.com/v1";

export function esListaDeFeriados(datos: unknown): datos is Feriado[] {
  return (
    Array.isArray(datos) &&
    datos.every(
      (f: unknown) => !!f && typeof (f as Feriado).fecha === "string" && typeof (f as Feriado).nombre === "string"
    )
  );
}

/**
 * El mercado de cambios opera los días hábiles bancarios, así que la lista que
 * manda es la de feriados bancarios. ArgentinaDatos la publica recién cuando
 * el BCRA la difunde: mientras el año no exista (404) se usan los feriados
 * nacionales, que los bancos también respetan.
 */
export async function pedirFeriados(anio: string, signal: AbortSignal): Promise<Feriado[]> {
  try {
    return await pedirJson(`${BASE}/feriados-bancarios/${anio}`, signal, esListaDeFeriados);
  } catch (error) {
    if (!(error instanceof ErrorHttp) || error.status !== 404) throw error;
    return pedirJson(`${BASE}/feriados/${anio}`, signal, esListaDeFeriados);
  }
}

export function feriadoDelDia(feriados: Feriado[] | null, hoy: string): string | null {
  return feriados?.find((f) => f.fecha === hoy)?.nombre ?? null;
}
