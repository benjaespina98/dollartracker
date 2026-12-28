import { expect, it, vi } from "vitest";
import history from "./history";
import market from "./market";

it("sin licencia de Twelve Data los endpoints no consultan ni entregan datos", async () => {
  const fetchEspia = vi.spyOn(globalThis, "fetch");
  for (const [ruta, handler] of [["market", market], ["history", history]] as const) {
    const res = await handler(new Request(`https://x.test/api/${ruta}`));
    expect(res.status).toBe(404);
  }
  expect(fetchEspia).not.toHaveBeenCalled();
});
