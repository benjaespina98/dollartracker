import { describe, expect, it } from "vitest";
import type { ResourceEntry } from "../hooks/useResource";
import type { Cotizacion } from "../types";
import vercel from "../../vercel.json";
import { aSerieMetal, esRespuestaBcra, metalUrl, onzaEnPesos } from "./metales";

const dia = (fecha: string, tipoPase: number, codigoMoneda = "XAU") => ({
  fecha,
  detalle: [{ codigoMoneda, descripcion: "ORO FINO (1 ONZA)", tipoPase, tipoCotizacion: 0 }],
});

describe("metalUrl", () => {
  it("pide las dos fechas, con 400 días hasta hoy", () => {
    expect(metalUrl("XAG", "2026-12-29")).toBe(
      "https://api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones/XAG?fechadesde=2025-11-24&fechahasta=2026-12-29"
    );
  });

  it("su dominio está permitido en la CSP", () => {
    const csp = vercel.headers[0].headers.find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp.match(/connect-src [^;]+/)![0].split(" ")).toContain(new URL(metalUrl("XAU", "2026-12-29")).origin);
  });
});

describe("esRespuestaBcra", () => {
  it("acepta la forma real y rechaza cualquier otra", () => {
    expect(esRespuestaBcra({ status: 200, results: [dia("2026-12-29", 3550.98)] })).toBe(true);
    for (const mala of [null, {}, { results: {} }, { results: [null] }, { results: [{ fecha: "2026-12-29" }] }]) {
      expect(esRespuestaBcra(mala)).toBe(false);
    }
    expect(esRespuestaBcra({ results: [{ fecha: "2026-12-29", detalle: [{ codigoMoneda: "XAU", tipoPase: "3550" }] }] })).toBe(false);
  });
});

describe("aSerieMetal", () => {
  it("ordena del más viejo al más nuevo y descarta ceros y otras monedas", () => {
    const results = [dia("2026-12-29", 3550.98), dia("2026-12-28", 3589.04), dia("2026-12-24", 0), dia("2026-12-23", 41, "XAG")];
    expect(aSerieMetal({ results }, "XAU")).toEqual([
      { fecha: "2026-12-28", valor: 3589.04 },
      { fecha: "2026-12-29", valor: 3550.98 },
    ]);
  });

  it("falla si no queda ningún valor, para no pisar lo guardado", () => {
    expect(() => aSerieMetal({ results: [] }, "XAU")).toThrow();
  });
});

describe("onzaEnPesos", () => {
  const ahora = Date.parse("2026-12-29T22:00:00Z");
  const onza = { fecha: "2026-12-29", valor: 3500 };
  const mep = (cambios: Partial<Cotizacion> = {}, savedAt: number | null = ahora): ResourceEntry<Cotizacion> => ({
    data: { moneda: "USD", casa: "bolsa", nombre: "Bolsa", compra: 1630, venta: 1650, fechaActualizacion: "2026-12-29T21:01:00.000Z", ...cambios },
    status: "ready",
    savedAt,
  });
  const MINUTO = 60_000;

  it("multiplica por el MEP venta", () => {
    expect(onzaEnPesos(onza, mep(), ahora)).toBe(3500 * 1650);
  });

  it("sigue valiendo el domingo, con los datos del viernes", () => {
    const domingo = Date.parse("2026-12-27T15:00:00Z");
    const viernes = mep({ fechaActualizacion: "2026-12-25T20:00:00.000Z" }, domingo);
    expect(onzaEnPesos({ fecha: "2026-12-25", valor: 3500 }, viernes, domingo)).not.toBeNull();
  });

  it("no inventa el valor si falta un dato o quedó viejo", () => {
    expect(onzaEnPesos(null, mep(), ahora)).toBeNull();
    expect(onzaEnPesos(onza, undefined, ahora)).toBeNull();
    expect(onzaEnPesos(onza, { data: null, status: "error", savedAt: null }, ahora)).toBeNull();
    expect(onzaEnPesos(onza, mep({ venta: 0 }), ahora)).toBeNull();
    expect(onzaEnPesos(onza, mep({}, ahora - 61 * MINUTO), ahora)).toBeNull();
    expect(onzaEnPesos(onza, mep({ fechaActualizacion: "2026-12-20T21:00:00.000Z" }), ahora)).toBeNull();
    expect(onzaEnPesos({ ...onza, fecha: "2026-12-20" }, mep(), ahora)).toBeNull();
  });
});
