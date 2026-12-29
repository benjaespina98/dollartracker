import { describe, expect, it } from "vitest";
import { acumuladoDelAnio, esSerie, hastaHoy, interanual, mesDelDato } from "./economia";

describe("hastaHoy", () => {
  const uva = [
    { fecha: "2026-12-27", valor: 2256.89 },
    { fecha: "2026-12-28", valor: 2258 },
    { fecha: "2026-12-29", valor: 2261.23 },
  ];

  it("descarta los valores futuros: el último que queda es el de hoy", () => {
    expect(hastaHoy(uva, "2026-12-28").at(-1)).toEqual({ fecha: "2026-12-28", valor: 2258 });
  });

  it("si hoy no está en la serie, queda el último anterior", () => {
    expect(hastaHoy([uva[0], uva[2]], "2026-12-28").at(-1)?.fecha).toBe("2026-12-27");
  });
});

describe("mesDelDato", () => {
  it("dice a qué mes corresponde la inflación", () => {
    expect(mesDelDato("2026-11-30")).toBe("Noviembre de 2026");
    expect(mesDelDato("2027-01-31")).toBe("Enero de 2027");
  });
});

describe("esSerie", () => {
  it("acepta una serie y rechaza respuestas con otra forma", () => {
    expect(esSerie([{ fecha: "2026-11-30", valor: 1.5 }])).toBe(true);
    expect(esSerie([])).toBe(false);
    expect(esSerie([{ fecha: "2026-11-30", valor: null }])).toBe(false);
    expect(esSerie({ error: "x" })).toBe(false);
  });
});

// Datos publicados de diciembre de 2025 a noviembre de 2026.
const VALORES = [2.8, 2.9, 2.9, 3.4, 2.6, 2.1, 1.9, 2.1, 1.7, 1.9, 2.2, 1.5];
const anual = VALORES.map((valor, i) => ({
  fecha: i === 0 ? "2025-12-31" : `2026-${String(i).padStart(2, "0")}-28`,
  valor,
}));

describe("interanual y acumulado del año", () => {
  it("componen los meses y coinciden con lo publicado", () => {
    expect(interanual(anual)).toBeCloseTo(31.9, 1);
    expect(acumuladoDelAnio(anual)).toBeCloseTo(28.3, 1);
  });

  it("en enero el acumulado es el dato de enero", () => {
    expect(acumuladoDelAnio([...anual, { fecha: "2027-01-31", valor: 2 }])).toBeCloseTo(2, 6);
  });

  it("si falta un mes no inventan un número", () => {
    const sinMarzo = anual.filter((p) => !p.fecha.startsWith("2026-03"));
    expect(interanual(sinMarzo)).toBeNull();
    expect(acumuladoDelAnio(sinMarzo)).toBeNull();
  });

  it("un hueco anterior al año en curso solo afecta a la interanual", () => {
    expect(interanual(anual.slice(1))).toBeNull();
    expect(acumuladoDelAnio(anual.slice(1))).toBeCloseTo(28.3, 1);
  });

  it("sin datos no hay resultado", () => {
    expect(interanual([])).toBeNull();
    expect(acumuladoDelAnio([])).toBeNull();
  });
});
