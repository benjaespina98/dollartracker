import { expect, it, vi } from "vitest";
import history from "./history";
import market from "./market";
import pagina from "./pagina";

it("sin licencia de Twelve Data los endpoints no consultan ni entregan datos", async () => {
  const fetchEspia = vi.spyOn(globalThis, "fetch");
  for (const [ruta, handler] of [["market", market], ["history", history]] as const) {
    const res = await handler(new Request(`https://x.test/api/${ruta}`));
    expect(res.status).toBe(404);
  }
  expect(fetchEspia).not.toHaveBeenCalled();
});

it("sin permiso de Binance /bitcoin-hoy lleva a la portada sin consultar nada", async () => {
  const fetchEspia = vi.spyOn(globalThis, "fetch");
  const res = await pagina(new Request("https://x.test/api/pagina?slug=bitcoin-hoy"));
  expect(res.status).toBe(307);
  expect(res.headers.get("location")).toBe("/");
  expect(fetchEspia).not.toHaveBeenCalled();
});
