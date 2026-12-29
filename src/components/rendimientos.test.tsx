import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ResourceEntry, ResourceStatus } from "../hooks/useResource";
import type { Billetera, PlazoFijo } from "../lib/rendimientos";
import CalculadoraRendimientos from "./CalculadoraRendimientos";
import DetalleRendimientos from "./DetalleRendimientos";
import RendimientosCard from "./RendimientosCard";

const bancos: PlazoFijo[] = [
  { entidad: "BANCO DE COMERCIO S.A.", tnaClientes: 0.2425, tnaNoClientes: 0.2425 },
  { entidad: "BANCO MERIDIAN S.A.", tnaClientes: 0.2425, tnaNoClientes: 0.2425 },
  { entidad: "BANCO PATAGONIA S.A.", tnaClientes: 0.16, tnaNoClientes: 0 },
];
const billeteras: Billetera[] = [
  { fondo: "NARANJA X", tna: 0.2, tea: 0.2213, tope: 1_000_000, fecha: "2026-12-29", condicionesCorto: "" },
  { fondo: "FIWIND", tna: 0.25, tea: 0.2839, tope: 750_000, fecha: "2026-12-29", condicionesCorto: "" },
];

const entrada = <T,>(data: T | null, status: ResourceStatus): ResourceEntry<T> => ({ data, status, savedAt: data ? 1 : null });
const limpiar = (html: string) => html.replace(/\u00a0/g, " ");
const tarjeta = (pf: ResourceEntry<PlazoFijo[]>, bi: ResourceEntry<Billetera[]>) =>
  limpiar(
    renderToStaticMarkup(
      <RendimientosCard icon={null} accent="#fff" plazoFijo={pf} billeteras={bi} favorito={false} onToggleFavorito={() => {}} />
    )
  );

describe("RendimientosCard", () => {
  it("muestra la tasa más alta de cada grupo en TEA, con su nombre y su tope", () => {
    const html = tarjeta(entrada(bancos, "ready"), entrada(billeteras, "ready"));
    expect(html).toContain("27,1% <span>TEA</span>");
    expect(html).toContain("Banco de Comercio y 1 más");
    expect(html).toContain("28,4% <span>TEA</span>");
    expect(html).toContain("Fiwind · hasta $ 750.000");
  });

  it("cargando, con error y sin conexión", () => {
    expect(tarjeta(entrada<PlazoFijo[]>(null, "loading"), entrada<Billetera[]>(null, "loading"))).toContain("skeleton");
    expect(tarjeta(entrada<PlazoFijo[]>(null, "error"), entrada<Billetera[]>(null, "error"))).toContain("No se pudo obtener el dato");
    expect(tarjeta(entrada(bancos, "stale"), entrada(billeteras, "ready"))).toContain("Sin conexión");
  });

  it("si falta una de las dos series muestra la otra", () => {
    const html = tarjeta(entrada(bancos, "ready"), entrada<Billetera[]>(null, "error"));
    expect(html).toContain("Banco de Comercio");
    expect(html).toContain("<dd>Sin dato</dd>");
  });

  it("sin ninguna tasa vigente lo dice en vez de quedar vacía", () => {
    expect(tarjeta(entrada<PlazoFijo[]>(null, "error"), entrada<Billetera[]>([], "ready"))).toContain("No se pudo obtener el dato");
  });
});

describe("DetalleRendimientos", () => {
  it("lista los dos grupos con la fecha del dato y la fuente", () => {
    const html = limpiar(renderToStaticMarkup(<DetalleRendimientos bancos={bancos} billeteras={billeteras} consultado={1} />));
    expect(html).toContain("Dato del 29/12");
    expect(html).toContain("Tasa para clientes");
    expect(html).toContain("Rinde hasta $ 1.000.000");
    expect(html).toContain("Fuente: ArgentinaDatos");
    expect(html.indexOf("Fiwind")).toBeLessThan(html.indexOf("Naranja X"));
  });
});

describe("CalculadoraRendimientos", () => {
  const calcular = (monto: string, dias: number) =>
    limpiar(
      renderToStaticMarkup(
        <CalculadoraRendimientos bancos={bancos} billeteras={billeteras} montoInicial={monto} diasIniciales={dias} />
      )
    );

  it("dice cuánto se gana con cada opción", () => {
    const html = calcular("100.000", 30);
    expect(html).toContain("+$ 1.993"); // 100.000 × 24,25% × 30 / 365
    expect(html).toContain("+$ 2.075"); // Fiwind: 28,39% TEA en 30 días
  });

  it("con un monto sobre el tope ordena por lo que se gana, no por la tasa", () => {
    const html = calcular("2.000.000", 30);
    expect(html.indexOf("Naranja X")).toBeLessThan(html.indexOf("Fiwind"));
  });

  it("ofrece los plazos en un control segmentado y marca el elegido", () => {
    const html = calcular("100.000", 90);
    const opciones = [...html.matchAll(/aria-pressed="(true|false)">([^<]+)</g)].map((m) => [m[2], m[1]]);
    expect(opciones).toEqual([
      ["30 días", "false"],
      ["60 días", "false"],
      ["90 días", "true"],
      ["365 días", "false"],
    ]);
  });

  it("muestra tres por grupo y ofrece ver el resto", () => {
    const muchos = Array.from({ length: 5 }, (_, i) => ({ ...bancos[0], entidad: `BANCO N${i}` }));
    const html = renderToStaticMarkup(<CalculadoraRendimientos bancos={muchos} billeteras={billeteras} />);
    expect(html.match(/Banco N\d/g)).toHaveLength(3);
    expect(html).toContain("Ver todas (5)");
    expect(html.match(/Ver todas/g)).toHaveLength(1);
  });

  it("avisa cuando falta el monto o ningún banco informa ese plazo", () => {
    expect(calcular("", 30)).toContain("Escribí un monto");
    expect(calcular("100.000", 60)).toContain("Ningún banco de la fuente informa una tasa a 60 días");
  });
});
