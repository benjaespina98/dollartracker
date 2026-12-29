import { hoyEnArgentina } from "../lib/fechas";
import { pedirJson } from "../lib/http";
import { aSerieMetal, esRespuestaBcra, metalUrl, type CodigoMetal } from "../lib/metales";
import { useResource } from "./useResource";

// Un dato por día hábil: como mucho una consulta cada 3 horas por metal, que
// trae el valor y el histórico juntos. Igual que en useRendimientos, la revisión
// es más seguida para renovar lo guardado apenas vence.
const VIGENCIA_MS = 3 * 60 * 60 * 1000;
const REVISION_MS = 30 * 60 * 1000;

const pedirMetal = (codigo: CodigoMetal) => async (signal: AbortSignal) =>
  aSerieMetal(await pedirJson(metalUrl(codigo, hoyEnArgentina()), signal, esRespuestaBcra), codigo);

const pedirOro = pedirMetal("XAU");
const pedirPlata = pedirMetal("XAG");

export function useMetales() {
  const comun = { intervalMs: REVISION_MS, vigenciaMs: VIGENCIA_MS };
  const oro = useResource({ cacheKey: "oro", fetcher: pedirOro, ...comun });
  const plata = useResource({ cacheKey: "plata", fetcher: pedirPlata, ...comun });
  return { oro, plata };
}
