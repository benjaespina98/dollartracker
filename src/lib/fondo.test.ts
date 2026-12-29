/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const leer = (ruta: string) => readFileSync(ruta, "utf-8");

describe("fondo de la app", () => {
  const css = leer("src/index.css").replace(/\/\*[\s\S]*?\*\//g, "");

  it("usa el mismo color oscuro en el CSS, el theme-color y el manifest", () => {
    const color = /--bg:\s*(#[0-9a-f]{6})/.exec(css)?.[1];
    expect(color).toBeDefined();
    expect(leer("index.html")).toContain(`<meta name="theme-color" content="${color}" />`);
    expect(leer("vite.config.ts")).toContain(`theme_color: '${color}'`);
    expect(leer("vite.config.ts")).toContain(`background_color: '${color}'`);
  });

  it("no depende de background-attachment: fixed, que iOS ignora", () => {
    expect(css).not.toMatch(/^\s*background-attachment:/m);
  });
});
