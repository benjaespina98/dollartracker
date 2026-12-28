// Vercel Edge Function: pide las cotizaciones a Twelve Data (API oficial,
// capa gratuita, requiere key) usando la key del lado del servidor —así
// nunca queda expuesta en el bundle del navegador— y reenvía la respuesta
// simplificada para que el frontend la consuma (ver corsHeaders en
// _symbols.ts para qué orígenes puede leerla un tercero).
export const config = { runtime: "edge" };

import { TWELVE_DATA_ACTIVO } from "../src/config/fuentes";
import { NO_CACHE, SYMBOLS, SYMBOL_LIST, comoObjeto, corsHeaders, pedirATwelveData, validarPedido } from "./_symbols";

// El plan gratuito de Twelve Data da 8 créditos por minuto y 800 por día, y
// cada refresco gasta uno por símbolo. SYMBOLS tiene que quedarse en 8 o menos:
// un símbolo de más agota el cupo del minuto en cada actualización y la
// sección Mercados entera empieza a fallar de forma intermitente (pasó el
// 2026-11-03, al sumar Ibovespa y Merval sin sacar nada). Con 8 símbolos y la
// caché de 30 minutos son ~384 créditos diarios, con margen de sobra;
// los mercados están cerrados la mayor parte del día igual. El
// stale-while-revalidate largo hace que el CDN siga sirviendo el último valor
// bueno aunque un refresco puntual falle.
const CACHE_30MIN = "s-maxage=1800, stale-while-revalidate=7200";

interface TwelveDataQuote {
  symbol: string;
  currency?: string;
  close?: string;
  previous_close?: string;
  change?: string;
  percent_change?: string;
  timestamp?: number;
  datetime?: string;
  code?: number;
  message?: string;
}

export default async function handler(req: Request): Promise<Response> {
  const origin = req.headers.get("origin");

  const rechazo = validarPedido(req, CACHE_30MIN);
  if (rechazo) return rechazo;

  // Ocultar las tarjetas no alcanza: el endpoint es público (ver fuentes.ts).
  if (!TWELVE_DATA_ACTIVO) {
    return new Response(JSON.stringify({ error: "fuente desactivada" }), {
      status: 404,
      headers: corsHeaders(NO_CACHE, origin),
    });
  }

  const apiKey = process.env.TWELVE_DATA_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "Falta configurar TWELVE_DATA_API_KEY en las variables de entorno de Vercel" }),
      { status: 500, headers: corsHeaders(NO_CACHE, origin) }
    );
  }

  const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(SYMBOL_LIST)}&apikey=${apiKey}`;

  const resultado = await pedirATwelveData(url, req);
  if (!resultado.ok) return resultado.response;

  const bySymbol = comoObjeto<TwelveDataQuote>(resultado.raw);
  if (!bySymbol) {
    return new Response(JSON.stringify({ error: "respuesta inesperada del proveedor de datos" }), {
      status: 502,
      headers: corsHeaders(NO_CACHE, origin),
    });
  }

  // Con más de un símbolo, Twelve Data devuelve un objeto keyed por símbolo.

  const payload: Record<string, unknown> = {};

  for (const [key, symbol] of Object.entries(SYMBOLS)) {
    const quote = bySymbol[symbol];
    if (!quote || quote.code || !quote.close) {
      payload[key] = null;
      continue;
    }

    const price = Number(quote.close);
    const previousClose = quote.previous_close !== undefined ? Number(quote.previous_close) : null;
    const change = quote.change !== undefined ? Number(quote.change) : null;
    const changePercent = quote.percent_change !== undefined ? Number(quote.percent_change) : null;

    payload[key] = {
      symbol: quote.symbol,
      currency: quote.currency ?? "USD",
      price,
      previousClose,
      change,
      changePercent,
      marketTime: quote.timestamp ?? null,
    };
  }

  // Si no salvamos ni un símbolo fue un fallo, no un resultado: cachear esa
  // respuesta 30 minutos dejaba todas las tarjetas en error aunque el problema
  // ya se hubiera resuelto. El cliente prefiere el 502 y usa su copia local.
  const anyResolved = Object.values(payload).some((value) => value !== null);
  if (!anyResolved) {
    return new Response(JSON.stringify({ error: "Twelve Data no devolvió ninguna cotización" }), {
      status: 502,
      headers: corsHeaders(NO_CACHE, origin),
    });
  }

  return new Response(JSON.stringify(payload), { status: 200, headers: corsHeaders(CACHE_30MIN, origin) });
}
