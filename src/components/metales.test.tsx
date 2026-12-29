import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ResourceEntry } from "../hooks/useResource";
import type { Cotizacion } from "../types";
import type { CardStatus } from "./CardShell";
import MetalCard from "./MetalCard";

const serie = [
  { fecha: "2026-12-24", valor: 3600 },
  { fecha: "2026-12-28", valor: 4000 },
  { fecha: "2026-12-29", valor: 3900 },
];
const mep = (): ResourceEntry<Cotizacion> => ({
  data: { moneda: "USD", casa: "bolsa", nombre: "Bolsa", compra: 1490, venta: 1500, fechaActualizacion: "2026-12-29T20:00:00.000Z" },
  status: "ready",
  savedAt: Date.now(),
});
const render = (data: typeof serie | null, status: CardStatus, dolar: ResourceEntry<Cotizacion> | undefined = mep()) =>
  renderToStaticMarkup(
    <MetalCard label="Oro" icon={null} accent="#fff" data={data} status={status} savedAt={1} mep={dolar} favorito={false} onToggleFavorito={() => {}} />
  ).replace(/\u00a0/g, " ");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-29T22:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("MetalCard", () => {
  it("muestra la onza en dólares, los pesos al MEP, la variación y la fecha del dato", () => {
    const html = render(serie, "ready");
    expect(html).toContain("US$ 3.900,00");
    expect(html).toContain("$ 5.850.000 al MEP");
    expect(html).toContain("2,50%");
    expect(html).toContain("día hábil anterior, 28/12");
    expect(html).toContain("29/12");
  });

  it("un sábado compara el viernes contra el jueves, no contra sí mismo", () => {
    vi.setSystemTime(new Date("2027-01-02T15:00:00Z"));
    expect(render(serie, "ready")).toContain("2,50%");
  });

  it("sin MEP al día lo dice y no muestra pesos", () => {
    const html = render(serie, "ready", { data: null, status: "error", savedAt: null });
    expect(html).toContain("Sin MEP al día");
    expect(html).not.toContain("al MEP");
    expect(html).toContain("US$ 3.900,00");
  });

  it("cargando, con error y sin conexión", () => {
    expect(render(null, "loading")).toContain("skeleton");
    expect(render(null, "error")).toContain("No se pudo obtener el dato");
    expect(render(serie, "stale")).toContain("Sin conexión");
  });
});
