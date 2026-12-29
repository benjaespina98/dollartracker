import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveToCache } from "../lib/offlineCache";
import { fetchResource } from "./useResource";

const HORA = 60 * 60 * 1000;
const almacen = new Map<string, string>();
const señal = new AbortController().signal;

beforeEach(() => {
  almacen.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => almacen.get(k) ?? null,
    setItem: (k: string, v: string) => void almacen.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("fetchResource con vigencia", () => {
  it("no vuelve a pedir lo guardado hace menos que la vigencia", async () => {
    const savedAt = saveToCache("x", "guardado", Date.now() - 2 * HORA);
    const pedir = vi.fn(async () => "nuevo");
    expect(await fetchResource("x", pedir, señal, 3 * HORA)).toEqual({ data: "guardado", status: "ready", savedAt });
    expect(pedir).not.toHaveBeenCalled();
  });

  it("pide de nuevo cuando venció", async () => {
    saveToCache("x", "guardado", Date.now() - 3 * HORA);
    expect((await fetchResource("x", async () => "nuevo", señal, 3 * HORA)).data).toBe("nuevo");
  });

  it("sin vigencia siempre pide, como el resto de las tarjetas", async () => {
    saveToCache("x", "guardado");
    expect((await fetchResource("x", async () => "nuevo", señal)).data).toBe("nuevo");
  });

  it("sin conexión muestra lo guardado como desactualizado, aunque sea reciente", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    saveToCache("x", "guardado");
    expect(await fetchResource("x", async () => "nuevo", señal, 3 * HORA)).toMatchObject({ data: "guardado", status: "stale" });
  });
});
