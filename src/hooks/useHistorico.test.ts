import { describe, expect, it } from "vitest";
import { hoyEnArgentina } from "../lib/fechas";
import { recortarRango, tieneHistorico, type SeriePunto } from "./useHistorico";

// La serie se arma desde el día argentino, igual que recortarRango: si se
// generara con new Date() local, el test fallaría de noche por el desfasaje.
function serieDeDias(cantidad: number): SeriePunto[] {
  const hoy = new Date(`${hoyEnArgentina()}T12:00:00Z`);
  return Array.from({ length: cantidad }, (_, i) => {
    const d = new Date(hoy);
    d.setUTCDate(d.getUTCDate() - (cantidad - 1 - i));
    return { fecha: d.toISOString().slice(0, 10), valor: 1000 + i };
  });
}

describe("tieneHistorico", () => {
  it("marca las casas de dólar, el euro y el real, que tienen serie", () => {
    for (const casa of ["oficial", "blue", "bolsa", "contadoconliqui", "cripto", "tarjeta", "mayorista", "eur_oficial", "brl_oficial"]) {
      expect(tieneHistorico(casa)).toBe(true);
    }
  });

  it("excluye una casa sin serie publicada", () => {
    expect(tieneHistorico("eur_blue")).toBe(false);
  });
});

describe("recortarRango", () => {
  const larga = serieDeDias(400);

  it("recorta a la ventana pedida", () => {
    // 7 días de corte incluyen hoy, así que son 8 puntos
    expect(recortarRango(larga, 7)).toHaveLength(8);
    expect(recortarRango(larga, 30)).toHaveLength(31);
    expect(recortarRango(larga, 365)).toHaveLength(366);
  });

  it("mantiene el orden cronológico", () => {
    const r = recortarRango(larga, 30);
    expect(r[0].fecha < r[r.length - 1].fecha).toBe(true);
  });

  it("cae al fallback cuando la ventana queda con menos de dos puntos", () => {
    // Una serie vieja (por feriados o por corte de la fuente) igual tiene que
    // poder dibujar una línea
    const vieja: SeriePunto[] = [
      { fecha: "2020-01-01", valor: 60 },
      { fecha: "2020-01-02", valor: 61 },
      { fecha: "2020-01-03", valor: 62 },
    ];
    expect(recortarRango(vieja, 7)).toHaveLength(2);
    expect(recortarRango(vieja, 7)).toEqual(vieja.slice(-2));
  });
});
