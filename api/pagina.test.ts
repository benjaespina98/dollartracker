import { afterEach, expect, it, vi } from "vitest";
import handler from "./pagina";

// Las pruebas cubren Bitcoin como si la fuente estuviera habilitada.
vi.mock("../src/config/fuentes", () => ({ BINANCE_ACTIVO: true }));

const PLANTILLA = '<body><div id="root"><h1>x</h1><!--precios--></div></body>';
const cotizacion = (venta: number) => ({
  moneda: "USD", casa: "x", nombre: "x", compra: venta - 20, venta, fechaActualizacion: "2026-12-23T18:05:00.000Z",
});

function red(respuestas: Record<string, unknown>) {
  vi.stubGlobal("fetch", vi.fn(async (entrada: string | URL) => {
    const url = String(entrada);
    if (url.includes("/plantillas/") && respuestas.plantilla !== null) return new Response(PLANTILLA);
    const clave = Object.keys(respuestas).find((k) => url.endsWith(k));
    return clave ? Response.json(respuestas[clave]) : new Response("", { status: 503 });
  }));
}

const pedir = (slug: string) => handler(new Request(`https://x.test/api/pagina?slug=${slug}`));

afterEach(() => vi.unstubAllGlobals());

it("escribe compra, venta, brecha y la hora de Argentina", async () => {
  red({ "/dolares/blue": cotizacion(1705), "/dolares/oficial": cotizacion(1655) });
  const res = await pedir("dolar-blue");
  const html = (await res.text()).replace(/\u00a0/g, " ");
  expect(html).toContain("venta $ 1.705,00");
  expect(html).toContain("15:05");
  expect(html).toContain("+3,0%");
  expect(html).toContain('"blue":');
  expect(res.headers.get("cache-control")).toContain("s-maxage=60");
});

it("si la fuente falla, sirve la página sin precio y la guarda poco", async () => {
  red({});
  const res = await pedir("dolar-blue");
  expect(res.status).toBe(200);
  expect(await res.text()).toContain("<h1>x</h1>");
  expect(res.headers.get("cache-control")).toContain("s-maxage=10");
});

it("riesgo país usa su propia fuente", async () => {
  red({ "/riesgo-pais/ultimo": { valor: 793, fecha: "2026-12-22" } });
  expect(await (await pedir("riesgo-pais")).text()).toContain("793 puntos básicos (dato del 22/12/2026)");
});

it("Bitcoin sale de la segunda fuente si la primera rechaza el pedido", async () => {
  red({
    "binance.vision/api/v3/ticker/24hr?symbol=BTCUSDT": {
      openPrice: "45000", lastPrice: "46800", priceChange: "1800", priceChangePercent: "4", closeTime: 1_798_050_000_000,
    },
  });
  const html = (await (await pedir("bitcoin-hoy")).text()).replace(/\u00a0/g, " ");
  expect(html).toContain("US$ 46.800,00, +4,00% en las últimas 24 horas");
});

it("sin plantilla o con una página desconocida lleva a la portada", async () => {
  red({ plantilla: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const slug of ["dolar-blue", "no-existe"]) {
    const res = await pedir(slug);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/");
  }
});
