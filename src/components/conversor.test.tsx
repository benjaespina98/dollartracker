import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Conversor, { type OpcionConversor } from "./Conversor";

describe("Conversor", () => {
  const html = renderToStaticMarkup(<Conversor opciones={[]} />);

  it("arranca de pesos a dólares, con teclado numérico y sin resultados", () => {
    expect(html).toContain("De <strong>pesos</strong> a <strong>dólares</strong>");
    expect(html).toContain('inputMode="decimal"');
    expect(html).toContain("Escribí un monto");
  });

  it("el botón de invertir dice hacia dónde va a convertir", () => {
    expect(html).toContain('aria-label="Invertir: convertir de dólares a pesos"');
  });

  it("ordena de mayor a menor, deja al final lo que no tiene dato y avisa lo guardado sin conexión", () => {
    const opcion = (nombre: string, venta: number | null, status: "ready" | "stale" | "error"): OpcionConversor => ({
      key: nombre,
      label: nombre,
      nombre: `Dólar ${nombre.toLowerCase()}`,
      icon: null,
      accent: "#fff",
      moneda: "USD",
      data:
        venta === null
          ? null
          : { moneda: "USD", casa: "blue", nombre, compra: venta - 20, venta, fechaActualizacion: "" },
      status,
      savedAt: Date.now(),
    });
    const lista = renderToStaticMarkup(
      <Conversor
        montoInicial="100.000"
        opciones={[opcion("Caro", 2000, "ready"), opcion("Caído", null, "error"), opcion("Barato", 1000, "stale")]}
      />
    );
    const posiciones = ["Barato", "Caro", "Caído"].map((n) => lista.indexOf(`aria-hidden="true">${n}<`));
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
    // Se ve el nombre corto; el completo queda para los lectores de pantalla
    expect(lista).toContain('<span class="visuallyHidden">Dólar barato</span><span aria-hidden="true">Barato</span>');
    expect(lista).toContain("(venta)");
    expect(lista).toContain("Sin conexión");
    expect(lista).toContain("Sin dato");
  });
});
