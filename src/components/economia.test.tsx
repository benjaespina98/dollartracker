import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CardStatus } from "./CardShell";
import CalculadoraInflacion from "./CalculadoraInflacion";
import AvisoFeriado from "./AvisoFeriado";
import DetalleInflacion from "./DetalleInflacion";
import InflacionCard from "./InflacionCard";
import Instalar from "./Instalar";
import Pie from "./Pie";
import UvaCard from "./UvaCard";

const comunes = { icon: null, accent: "#fff", savedAt: null, favorito: false, onToggleFavorito: () => {} };

const inflacion = [
  { fecha: "2026-10-31", valor: 2.2 },
  { fecha: "2026-11-30", valor: 1.5 },
];
const uva = [
  { fecha: "2026-12-27", valor: 2256.89 },
  { fecha: "2026-12-28", valor: 2258 },
  { fecha: "2026-12-29", valor: 2261.23 },
];

const tarjetas: [string, (data: typeof uva | null, status: CardStatus) => string][] = [
  ["InflacionCard", (data, status) => renderToStaticMarkup(<InflacionCard {...comunes} data={data} status={status} />)],
  ["UvaCard", (data, status) => renderToStaticMarkup(<UvaCard {...comunes} data={data} status={status} />)],
];

describe.each(tarjetas)("%s: estados", (_, render) => {
  it("cargando", () => expect(render(null, "loading")).toContain("skeleton"));
  it("con error y sin dato guardado", () => expect(render(null, "error")).toContain("No se pudo obtener el dato"));
  it("sin conexión con dato guardado", () => expect(render(uva, "stale")).toContain("Sin conexión"));
});

describe("InflacionCard", () => {
  it("muestra el valor, el mes al que corresponde y el mes anterior", () => {
    const html = renderToStaticMarkup(<InflacionCard {...comunes} data={inflacion} status="ready" />);
    expect(html).toContain("1,5%");
    expect(html).toContain("Noviembre de 2026");
    expect(html).toContain("Octubre: 2,2%");
    expect(html).toContain("Últimos 2 meses. Octubre de 2026: 2,2%; Noviembre de 2026: 1,5%");
  });

  it("sin los meses necesarios no muestra una interanual a medias", () => {
    const html = renderToStaticMarkup(<InflacionCard {...comunes} data={inflacion} status="ready" />);
    expect(html).toContain("<dt>Interanual</dt><dd>sin dato</dd>");
  });

  it("el detalle se recorre con teclado y anuncia mes y valor", () => {
    const html = renderToStaticMarkup(<DetalleInflacion serie={inflacion} />);
    expect(html).toContain('role="slider"');
    expect(html).toContain('aria-valuetext="Noviembre de 2026: 1,5%"');
    expect(html).toContain("5 años");
    expect(html).toContain("Calculadora");
  });

  it("la calculadora dice el resultado en una frase y deja compartirlo", () => {
    const html = renderToStaticMarkup(
      <CalculadoraInflacion serie={inflacion} montoInicial="100.000" origenInicial="2026-10" />
    ).replace(/\u00a0/g, " ");
    expect(html).toContain("$ 100.000 de octubre de 2026 equivalen a $ 101.500 en noviembre de 2026.");
    expect(html).toContain("¿De cuándo es ese monto?");
    expect(html).toContain('aria-label="Compartir el resultado"');
    expect(html).toContain("</svg>Compartir</button>");
  });

  it("muestra centavos solo si redondear cambiaría el sentido", () => {
    const frase = (monto: string) =>
      renderToStaticMarkup(
        <CalculadoraInflacion serie={inflacion} montoInicial={monto} origenInicial="2026-10" />
      ).replace(/\u00a0/g, " ");
    expect(frase("162.580")).toContain("$ 162.580 de octubre de 2026 equivalen a $ 165.019 en");
    expect(frase("0,50")).toContain("$ 0,50 de octubre de 2026 equivalen a $ 0,51 en");
    expect(frase("1.000,75")).toContain("$ 1.000,75 de octubre de 2026 equivalen a $ 1.015,76 en");
  });
});

describe("UvaCard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 23:00 del 28 en Argentina: en UTC ya es 29.
    vi.setSystemTime(new Date("2026-12-29T02:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("muestra el valor de hoy en hora argentina, no el último de la serie", () => {
    const html = renderToStaticMarkup(<UvaCard {...comunes} data={uva} status="ready" />);
    expect(html).toContain("2.258,00");
    expect(html).not.toContain("2.261,23");
  });
});

describe("AvisoFeriado", () => {
  it("nombra el feriado", () => {
    expect(renderToStaticMarkup(<AvisoFeriado nombre="Navidad" />)).toContain("Hoy es feriado: Navidad");
  });

  it("sin feriado no muestra nada", () => {
    expect(renderToStaticMarkup(<AvisoFeriado nombre={null} />)).toBe("");
  });
});

describe("Pie", () => {
  const html = renderToStaticMarkup(<Pie slugActual={null} onNavegar={() => () => {}} />);

  it("cita las dos fuentes con su enlace y lleva a privacidad y a 200ok.dev", () => {
    expect(html).toContain('href="https://dolarapi.com"');
    expect(html).toContain('href="https://argentinadatos.com"');
    expect(html).toContain('href="/privacidad.html"');
    expect(html).toContain("200ok.dev");
  });
});

describe("Instalar", () => {
  it("en escritorio explica los dos sistemas y no ofrece un botón que no funcionaría", () => {
    const html = renderToStaticMarkup(<Instalar />);
    expect(html).toContain("Agregar a inicio");
    expect(html).toContain("Agregar a pantalla principal");
    expect(html).not.toContain("<button");
  });
});
