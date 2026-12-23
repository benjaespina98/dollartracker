import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sembrarDatosServidor } from "./datosServidor";
import { loadFromCache, saveToCache } from "./offlineCache";

const almacen = new Map<string, string>();

beforeEach(() => {
  almacen.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => almacen.get(k) ?? null,
    setItem: (k: string, v: string) => void almacen.set(k, v),
  });
});

afterEach(() => vi.unstubAllGlobals());

const json = JSON.stringify({ savedAt: 100, valores: { blue: { venta: 1705 } } });

it("deja los precios del servidor como último dato bueno", () => {
  sembrarDatosServidor(json);
  expect(loadFromCache("blue")).toEqual({ data: { venta: 1705 }, savedAt: 100 });
});

it("no pisa un dato local más nuevo", () => {
  saveToCache("blue", { venta: 1710 }, 200);
  sembrarDatosServidor(json);
  expect(loadFromCache("blue")?.data).toEqual({ venta: 1710 });
});

it("tolera que no haya bloque o que esté dañado", () => {
  for (const malo of [null, undefined, "", "{", "null", "{}"]) expect(() => sembrarDatosServidor(malo)).not.toThrow();
});
