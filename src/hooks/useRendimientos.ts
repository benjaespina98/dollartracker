import { hoyEnArgentina } from "../lib/fechas";
import { pedirJson } from "../lib/http";
import {
  BILLETERAS_URL,
  billeterasVigentes,
  esListaBilleteras,
  esListaPlazoFijo,
  PLAZO_FIJO_URL,
} from "../lib/rendimientos";
import { useResource } from "./useResource";

// Una consulta cada 3 horas por serie. La revisión es más seguida que la
// vigencia para que lo guardado en una visita anterior se renueve al cumplirlas,
// y no 3 horas después de abrir la app.
const VIGENCIA_MS = 3 * 60 * 60 * 1000;
const REVISION_MS = 30 * 60 * 1000;

const pedirPlazoFijo = async (signal: AbortSignal) =>
  // Se guarda solo lo que se usa: la respuesta trae logos y textos legales largos
  (await pedirJson(PLAZO_FIJO_URL, signal, esListaPlazoFijo)).map(({ entidad, tnaClientes, tnaNoClientes, tasas }) => ({
    entidad,
    tnaClientes,
    tnaNoClientes,
    tasas,
  }));

// La vigencia se decide al recibir el dato: sin conexión se sigue mostrando lo
// último que se guardó, con su fecha.
const pedirBilleteras = async (signal: AbortSignal) =>
  billeterasVigentes(await pedirJson(BILLETERAS_URL, signal, esListaBilleteras), hoyEnArgentina());

export function useRendimientos() {
  const comun = { intervalMs: REVISION_MS, vigenciaMs: VIGENCIA_MS };
  const plazoFijo = useResource({ cacheKey: "plazoFijo", fetcher: pedirPlazoFijo, ...comun });
  const billeteras = useResource({ cacheKey: "billeteras", fetcher: pedirBilleteras, ...comun });
  return { plazoFijo, billeteras };
}
