import { useEffect, useState } from "react";
import { hoyEnArgentina } from "../lib/fechas";
import { feriadoDelDia, pedirFeriados, type Feriado } from "../lib/feriados";
import { loadFromCache, saveToCache } from "../lib/offlineCache";

interface CacheFeriados {
  fetchedAt: string;
  feriados: Feriado[];
}

/**
 * Nombre del feriado de hoy (hora argentina), o null. Se consulta una vez por
 * día; si la fuente falla se usa la lista ya guardada del año y, sin ella, no
 * se avisa nada.
 */
export function useFeriado(): string | null {
  // Se recalcula en cada render: la app se re-renderiza con cada refresco, así
  // que el aviso cambia solo al pasar la medianoche.
  const hoy = hoyEnArgentina();
  const [feriados, setFeriados] = useState<Feriado[] | null>(null);

  useEffect(() => {
    const anio = hoy.slice(0, 4);
    const clave = `feriados:${anio}`;
    const guardado = loadFromCache<CacheFeriados>(clave)?.data;
    const controlador = new AbortController();

    const pedido =
      guardado?.fetchedAt === hoy
        ? Promise.resolve(guardado.feriados)
        : pedirFeriados(anio, controlador.signal).then((lista) => {
            saveToCache<CacheFeriados>(clave, { fetchedAt: hoy, feriados: lista });
            return lista;
          });

    pedido
      .catch(() => guardado?.feriados ?? null)
      .then((lista) => {
        if (!controlador.signal.aborted) setFeriados(lista);
      });

    return () => controlador.abort();
  }, [hoy]);

  return feriadoDelDia(feriados, hoy);
}
