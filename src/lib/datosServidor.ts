import { loadFromCache, saveToCache } from "./offlineCache";

/** id del bloque JSON que api/pagina agrega al HTML de cada cotización. */
export const ID_DATOS = "datos-servidor";

export interface DatosServidor {
  /** Date.now() de cuando el servidor consultó las fuentes */
  savedAt: number;
  /** Clave del caché local → dato, con la misma forma que guarda la app */
  valores: Record<string, unknown>;
}

/**
 * Pasa los precios que vinieron en el HTML al caché local, antes del primer
 * render: la app arranca mostrándolos y, si una fuente no responde, quedan
 * como último dato bueno en vez de "No se pudo obtener el dato". Nunca pisa un
 * dato guardado más nuevo (el HTML puede venir de la caché del CDN).
 */
export function sembrarDatosServidor(json: string | null | undefined): void {
  if (!json) return;
  try {
    const { savedAt, valores } = JSON.parse(json) as DatosServidor;
    for (const [clave, dato] of Object.entries(valores)) {
      if ((loadFromCache(clave)?.savedAt ?? 0) < savedAt) saveToCache(clave, dato, savedAt);
    }
  } catch {
    // Bloque dañado: la app pide los datos como siempre.
  }
}
