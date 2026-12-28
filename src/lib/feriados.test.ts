import { afterEach, describe, expect, it, vi } from "vitest";
import { feriadoDelDia, pedirFeriados } from "./feriados";

const navidad = [{ fecha: "2026-12-25", nombre: "Navidad" }];

function responder(porRuta: Record<string, number>) {
  const fetchFalso = vi.fn(async (url: string) => {
    const status = porRuta[new URL(url).pathname] ?? 500;
    return new Response(status === 200 ? JSON.stringify(navidad) : "{}", { status });
  });
  vi.stubGlobal("fetch", fetchFalso);
  return fetchFalso;
}

afterEach(() => vi.unstubAllGlobals());

describe("feriadoDelDia", () => {
  it("devuelve el nombre solo si hoy está en la lista", () => {
    expect(feriadoDelDia(navidad, "2026-12-25")).toBe("Navidad");
    expect(feriadoDelDia(navidad, "2026-12-28")).toBeNull();
    expect(feriadoDelDia(null, "2026-12-25")).toBeNull();
  });
});

describe("pedirFeriados", () => {
  const pedir = () => pedirFeriados("2027", new AbortController().signal);

  it("usa los feriados bancarios", async () => {
    const fetchFalso = responder({ "/v1/feriados-bancarios/2027": 200 });
    await expect(pedir()).resolves.toEqual(navidad);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it("cae a los nacionales mientras los bancarios del año no estén publicados", async () => {
    responder({ "/v1/feriados-bancarios/2027": 404, "/v1/feriados/2027": 200 });
    await expect(pedir()).resolves.toEqual(navidad);
  });

  it("ante otra falla no inventa: propaga el error", async () => {
    responder({ "/v1/feriados-bancarios/2027": 400, "/v1/feriados/2027": 200 });
    await expect(pedir()).rejects.toThrow("HTTP 400");
  });
});
