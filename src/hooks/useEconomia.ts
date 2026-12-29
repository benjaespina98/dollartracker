import { DIAS_UVA_A_GUARDAR, esSerie, INFLACION_DESDE, INFLACION_URL, UVA_URL } from "../lib/economia";
import { pedirJson } from "../lib/http";
import { useResource } from "./useResource";

// Son datos que cambian una vez por día (UVA) o por mes (inflación).
const INTERVALO_MS = 6 * 60 * 60 * 1000;

const pedirInflacion = async (signal: AbortSignal) =>
  (await pedirJson(INFLACION_URL, signal, esSerie)).filter((p) => p.fecha >= INFLACION_DESDE);

const pedirUva = async (signal: AbortSignal) =>
  (await pedirJson(UVA_URL, signal, esSerie)).slice(-DIAS_UVA_A_GUARDAR);

export function useEconomia() {
  const inflacion = useResource({ cacheKey: "inflacion", fetcher: pedirInflacion, intervalMs: INTERVALO_MS });
  const uva = useResource({ cacheKey: "uva", fetcher: pedirUva, intervalMs: INTERVALO_MS });
  return { inflacion, uva };
}
