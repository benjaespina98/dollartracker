import { describe, expect, it } from "vitest";
import { esSerie, hastaHoy, mesDelDato } from "./economia";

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
