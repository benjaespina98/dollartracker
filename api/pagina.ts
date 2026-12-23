// Vercel Edge Function: sirve /dolar-blue, /riesgo-pais… (ver "rewrites" en
// vercel.json) con el precio del momento ya escrito en el HTML. Un buscador no
// siempre logra ejecutar los pedidos de la app, y guardaba la página sin precio.
export const config = { runtime: "edge" };

import { PAGINAS, type PaginaMoneda } from "../src/config/paginas";
import { aCotizacionBinance, binanceTickerUrl, esTicker24h } from "../src/lib/bitcoin";
import { dolares, entero, pesos, porcentaje } from "../src/lib/format";
import { esCotizacion, esRiesgoPais } from "../src/lib/http";
import { insertarPrecios } from "../src/lib/paginasHtml";

const ESPERA_MS = 3000;
const CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=600";
// Sin precio se guarda muy poco: enseguida se vuelve a intentar.
const CACHE_SIN_PRECIO = "public, max-age=0, s-maxage=10";

// api.binance.com rechaza a los servidores de Estados Unidos, donde puede correr
// esta función; el espejo público no, pero es más lento. Vale el primero que responda.
const BTC_URLS = [
  binanceTickerUrl("BTCUSDT"),
  "https://data-api.binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT",
];
const RIESGO_URL = "https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo";

// La función corre en UTC: la hora se escribe siempre en la de Argentina.
const fechaHora = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Argentina/Buenos_Aires",
});

async function pedir<T>(url: string, validar: (datos: unknown) => datos is T): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MS) });
    const datos: unknown = res.ok ? await res.json() : null;
    return validar(datos) ? datos : null;
  } catch {
    return null;
  }
}

const urlCotizacion = (clave: string) =>
  clave.endsWith("_oficial")
    ? `https://dolarapi.com/v1/cotizaciones/${clave.slice(0, 3)}`
    : `https://dolarapi.com/v1/dolares/${clave}`;

interface Precios {
  frases: string[];
  valores: Record<string, unknown>;
}

async function preciosDe({ clave, nombre }: PaginaMoneda): Promise<Precios | null> {
  if (clave === "riesgoPais") {
    const dato = await pedir(RIESGO_URL, esRiesgoPais);
    if (!dato) return null;
    const fecha = dato.fecha.slice(0, 10).split("-").reverse().join("/");
    return {
      frases: [`Riesgo país de Argentina: ${entero.format(dato.valor)} puntos básicos (dato del ${fecha}).`],
      valores: { riesgoPais: dato },
    };
  }

  if (clave === "btc") {
    const ticker = await Promise.any(
      BTC_URLS.map(async (url) => (await pedir(url, esTicker24h)) ?? Promise.reject(new Error("sin dato")))
    ).catch(() => null);
    if (!ticker) return null;
    const btc = aCotizacionBinance(ticker, "BTCUSDT");
    const cambio = btc.changePercent ?? 0;
    return {
      frases: [
        `Bitcoin: ${dolares.format(btc.price)}, ${cambio > 0 ? "+" : ""}${porcentaje(cambio)} en las últimas 24 horas (dato del ${fechaHora.format(ticker.closeTime)}).`,
      ],
      valores: { "binance:btc": btc },
    };
  }

  const esDolar = !clave.endsWith("_oficial");
  const [dato, oficial] = await Promise.all([
    pedir(urlCotizacion(clave), esCotizacion),
    esDolar && clave !== "oficial" ? pedir(urlCotizacion("oficial"), esCotizacion) : null,
  ]);
  if (!dato) return null;

  const frases = [
    `${nombre}: compra ${pesos.format(dato.compra)}, venta ${pesos.format(dato.venta)} (dato del ${fechaHora.format(new Date(dato.fechaActualizacion))}).`,
  ];
  // El tarjeta es el oficial más impuestos: ahí la brecha no dice nada (la app tampoco la muestra).
  if (oficial && oficial.venta > 0 && clave !== "tarjeta") {
    const brecha = (dato.venta / oficial.venta - 1) * 100;
    frases.push(`Brecha con el dólar oficial: ${brecha > 0 ? "+" : ""}${porcentaje(brecha, 1)}.`);
  }
  return { frases, valores: { [clave]: dato, ...(oficial ? { oficial } : {}) } };
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug") ?? url.pathname.slice(1);
  const pagina = PAGINAS.find((p) => p.slug === slug);
  // Ante cualquier problema con la plantilla, la portada: nunca una página rota.
  const aPortada = () =>
    new Response(null, { status: 307, headers: { Location: "/", "Cache-Control": "no-store" } });
  if (!pagina) return aPortada();

  try {
    const [plantilla, precios] = await Promise.all([
      fetch(new URL(`/plantillas/${pagina.slug}.html`, url.origin), { signal: AbortSignal.timeout(5000) }),
      preciosDe(pagina).catch(() => null),
    ]);
    if (!plantilla.ok) {
      console.error(`plantilla ${pagina.slug}: HTTP ${plantilla.status}`);
      return aPortada();
    }
    const html = await plantilla.text();
    return new Response(
      precios ? insertarPrecios(html, precios.frases, { savedAt: Date.now(), valores: precios.valores }) : html,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": precios ? CACHE : CACHE_SIN_PRECIO,
        },
      }
    );
  } catch (error) {
    console.error("api/pagina", error);
    return aPortada();
  }
}
