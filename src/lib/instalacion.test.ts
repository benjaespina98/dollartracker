import { describe, expect, it } from "vitest";
import { detectarPlataforma, esNavegadorEmbebido } from "./instalacion";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";

describe("detectarPlataforma", () => {
  it("distingue iPhone, Android y escritorio", () => {
    expect(detectarPlataforma(IPHONE, 5)).toBe("iphone");
    expect(detectarPlataforma(ANDROID, 5)).toBe("android");
    expect(detectarPlataforma(WINDOWS, 10)).toBe("escritorio");
  });

  it("reconoce el iPad, que se presenta como Mac", () => {
    expect(detectarPlataforma(MAC, 5)).toBe("iphone");
    expect(detectarPlataforma(MAC, 0)).toBe("escritorio");
  });
});

describe("esNavegadorEmbebido", () => {
  it("detecta el navegador de Instagram y no el común", () => {
    expect(esNavegadorEmbebido(`${IPHONE} Instagram 390.0`)).toBe(true);
    expect(esNavegadorEmbebido(IPHONE)).toBe(false);
  });
});
