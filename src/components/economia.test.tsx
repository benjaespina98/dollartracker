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
import VistasDetalle from "./VistasDetalle";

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
  });

  it("la calculadora da el resultado en una fila y deja compartirlo", () => {
    const html = renderToStaticMarkup(
      <CalculadoraInflacion serie={inflacion} montoInicial="100.000" origenInicial="2026-10" />
    ).replace(/\u00a0/g, " ");
    expect(html).toContain("En noviembre de 2026");
    expect(html).toContain("Inflación del período: 1,5%");
    expect(html).toContain("<strong>$ 101.500</strong>");
    expect(html).toContain('aria-label="Desde qué mes"');
    expect(html).toContain('aria-label="Compartir el resultado"');
    expect(html).toContain("</svg>Compartir</button>");
  });

  it("muestra centavos solo si redondear cambiaría el sentido", () => {
    const resultado = (monto: string) =>
      renderToStaticMarkup(
        <CalculadoraInflacion serie={inflacion} montoInicial={monto} origenInicial="2026-10" />
      ).replace(/\u00a0/g, " ");
    expect(resultado("162.580")).toContain("<strong>$ 165.019</strong>");
    expect(resultado("0,50")).toContain("<strong>$ 0,51</strong>");
    expect(resultado("1.000,75")).toContain("<strong>$ 1.015,76</strong>");
  });

  it("sin monto no muestra un resultado ni ofrece compartirlo", () => {
    const html = renderToStaticMarkup(<CalculadoraInflacion serie={inflacion} montoInicial="" />);
    expect(html).toContain("Escribí un monto");
    expect(html).not.toContain("Compartir");
  });
});

describe("VistasDetalle", () => {
  const render = (vistaInicial?: string) =>
    renderToStaticMarkup(
      <VistasDetalle
        tarjeta="Inflación"
        nombreDatos="Histórico"
        calculadora={<p>calculadora</p>}
        vistaInicial={vistaInicial}
      >
        <p>resumen</p>
      </VistasDetalle>
    );

  it("abre en los datos, y la calculadora reemplaza al resumen", () => {
    expect(render()).toContain("<p>resumen</p>");
    expect(render()).not.toContain("<p>calculadora</p>");
    expect(render("Calculadora")).toContain("<p>calculadora</p>");
    expect(render("Calculadora")).not.toContain("<p>resumen</p>");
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

  it("cita las fuentes con su enlace y lleva a privacidad y a 200ok.dev", () => {
    expect(html).toContain('href="https://dolarapi.com"');
    expect(html).toContain('href="https://argentinadatos.com"');
    expect(html).toContain('href="https://www.bcra.gob.ar/apis-banco-central/"');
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
