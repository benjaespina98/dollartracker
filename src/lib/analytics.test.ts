import { describe, expect, it } from "vitest";
import { limpiarUrl } from "./analytics";

const limpiar = (url: string) => limpiarUrl({ type: "pageview" as const, url }).url;

describe("limpiarUrl", () => {
  it("quita los parámetros y el fragmento", () => {
    expect(limpiar("https://x.app/dolar-blue?email=a%40b.com&fbclid=123#token")).toBe("https://x.app/dolar-blue");
  });

  it("conserva los parámetros de campaña", () => {
    expect(limpiar("https://x.app/?utm_source=ig&id=7")).toBe("https://x.app/?utm_source=ig");
  });

  it("no toca una dirección sin parámetros", () => {
    expect(limpiar("https://x.app/")).toBe("https://x.app/");
  });
});
