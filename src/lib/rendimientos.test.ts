import { describe, expect, it } from "vitest";
import {
  billeterasVigentes,
  esListaBilleteras,
  esListaPlazoFijo,
  ganancia,
  nombreEntidad,
  opcionesBilleteras,
  opcionesPlazoFijo,
  teaDesdeTna,
  type Billetera,
  type PlazoFijo,
} from "./rendimientos";

const cuenta = (fondo: string, resto: Partial<Billetera> = {}): Billetera => ({
  fondo,
  tna: 0.2,
  tea: 0.2213,
  tope: 0,
  fecha: "2026-12-29",
  condicionesCorto: "",
  plazoMinDias: 0,
  plazoMaxDias: 0,
  ...resto,
});
const banco = (entidad: string, clientes: number, noClientes: number, tasas?: PlazoFijo["tasas"]): PlazoFijo => ({
  entidad,
  tnaClientes: clientes,
  tnaNoClientes: noClientes,
  tasas,
});
const tasaDe = (tna: number, dias = 30) => expect.closeTo(teaDesdeTna(tna, dias), 10);

describe("validación", () => {
  it("acepta la forma de la fuente y rechaza otra", () => {
    expect(esListaPlazoFijo([banco("BANCO BICA S.A.", 0.24, 0.24)])).toBe(true);
    expect(esListaPlazoFijo([{ entidad: "X", tnaClientes: "24%" }])).toBe(false);
    expect(esListaPlazoFijo([])).toBe(false);
    expect(esListaBilleteras([cuenta("UALA")])).toBe(true);
    expect(esListaBilleteras([{ fondo: "UALA", tna: 0.2 }])).toBe(false);
    expect(esListaBilleteras({ error: "x" })).toBe(false);
  });
});

describe("TEA y ganancia", () => {
  it("coincide con la TEA que publican la fuente y los bancos", () => {
    // UALA: TNA 19% con pago diario, TEA 20,92%. Voii: TNA 23% a 30 días, TEA 25,59%
    expect(teaDesdeTna(0.19, 1)).toBeCloseTo(0.2092, 4);
    expect(teaDesdeTna(0.23, 30)).toBeCloseTo(0.2559, 4);
  });

  it("en un plazo fijo la ganancia es el interés del banco: monto × TNA × días / 365", () => {
    const tea = teaDesdeTna(0.24, 30);
    expect(ganancia({ tea, tope: null }, 100_000, 30)).toBeCloseTo((100_000 * 0.24 * 30) / 365, 6);
  });

  it("por encima del tope solo rinde el tope", () => {
    const o = { tea: 0.25, tope: 750_000 };
    expect(ganancia(o, 2_000_000, 30)).toBe(ganancia(o, 750_000, 30));
    expect(ganancia({ tea: 0.25, tope: null }, 100, 365)).toBeCloseTo(25, 8);
  });
});

describe("billeterasVigentes", () => {
  it("acepta datos de hasta siete días y descarta los más viejos", () => {
    const lista = [cuenta("A", { fecha: "2026-12-29" }), cuenta("B", { fecha: "2026-12-22" }), cuenta("C", { fecha: "2026-12-21" }), cuenta("D", { fecha: "2023-09-25" })];
    expect(billeterasVigentes(lista, "2026-12-29").map((b) => b.fondo)).toEqual(["A", "B"]);
  });

  it("descarta las que no rinden y las que son en criptopesos", () => {
    const lista = [cuenta("BICA CUENTA POSITIVA 1", { tna: 0, tea: 0 }), cuenta("BELO"), cuenta("UALA")];
    expect(billeterasVigentes(lista, "2026-12-29").map((b) => b.fondo)).toEqual(["UALA"]);
  });

  it("descarta las que son solo para empresas, no las que además aceptan personas", () => {
    const lista = [
      cuenta("CRESIUM", { condicionesCorto: "Solo Personas Jurídicas." }),
      cuenta("AMBAS", { condicionesCorto: "Personas humanas y jurídicas." }),
    ];
    expect(billeterasVigentes(lista, "2026-12-29").map((b) => b.fondo)).toEqual(["AMBAS"]);
  });
});

describe("opcionesBilleteras", () => {
  it("ordena de mayor a menor y conserva tope y condición", () => {
    const lista = [
      cuenta("UALA", { tea: 0.2092, tope: 1_000_000 }),
      cuenta("CRESIUM", { tea: 0.2327, condicionesCorto: "Solo Personas Jurídicas." }),
    ];
    expect(opcionesBilleteras(lista)).toEqual([
      { id: "Cresium", nombre: "Cresium", tea: 0.2327, tope: null, notas: ["Solo Personas Jurídicas"] },
      { id: "Ualá", nombre: "Ualá", tea: 0.2092, tope: 1_000_000, notas: [] },
    ]);
  });

  it("si la fuente no trae la TEA la calcula con pago diario", () => {
    expect(opcionesBilleteras([cuenta("X", { tna: 0.19, tea: 0 })])[0].tea).toBeCloseTo(0.2092, 4);
  });

  it("para un caso deja solo las del plazo y el rango de saldo que corresponden", () => {
    const lista = [
      cuenta("FRASCO", { plazoMinDias: 7, plazoMaxDias: 13 }),
      cuenta("RANGO", { tope: 2_250_000, condicionesCorto: "de $750.001 hasta $2.250.000" }),
      cuenta("LIBRE", { tope: 1_000_000 }),
    ];
    const nombres = (monto: number, dias: number) =>
      opcionesBilleteras(lista, { monto, dias }).map((o) => o.nombre).sort();
    expect(nombres(100_000, 30)).toEqual(["Libre"]);
    expect(nombres(1_000_000, 10)).toEqual(["Frasco", "Libre", "Rango"]);
    expect(nombres(5_000_000, 30)).toEqual(["Libre"]);
  });
});

describe("opcionesPlazoFijo", () => {
  it("usa la tasa abierta a todos y aclara cuando es solo para clientes", () => {
    const lista = [banco("BANCO MARIVA S.A.", 0.24, 0.24), banco("BANCO PATAGONIA S.A.", 0.16, 0)];
    expect(opcionesPlazoFijo(lista, 100_000, 30)).toMatchObject([
      { nombre: "Banco Mariva", tea: tasaDe(0.24), notas: [] },
      { nombre: "Banco Patagonia", tea: tasaDe(0.16), notas: ["Tasa para clientes"] },
    ]);
  });

  it("muestra las dos tasas cuando difieren para clientes y no clientes", () => {
    expect(opcionesPlazoFijo([banco("BANCO DINO S.A.", 0.2, 0.22)], 100_000, 30)).toMatchObject([
      { tea: tasaDe(0.22), notas: ["Si no sos cliente"] },
      { tea: tasaDe(0.2), notas: ["Tasa para clientes"] },
    ]);
  });

  const macro = banco("BANCO MACRO S.A.", 0.23, 0, [
    { montoMinimo: 1, montoMaximo: 4999999.99, plazoMinDias: 30, plazoMaxDias: 35, tna: 0.23 },
    { montoMinimo: 5000000, montoMaximo: null, plazoMinDias: 30, plazoMaxDias: 35, tna: 0.235 },
    { montoMinimo: 1, montoMaximo: null, plazoMinDias: 60, plazoMaxDias: 89, tna: 0.2175 },
  ]);

  it("elige el tramo por monto y por plazo", () => {
    expect(opcionesPlazoFijo([macro], 100_000, 30)[0].tea).toEqual(tasaDe(0.23));
    expect(opcionesPlazoFijo([macro], 5_000_000, 30)[0].tea).toEqual(tasaDe(0.235));
    expect(opcionesPlazoFijo([macro], 100_000, 60)[0].tea).toEqual(tasaDe(0.2175, 60));
  });

  it("no inventa una tasa para un plazo que el banco no informa", () => {
    expect(opcionesPlazoFijo([macro, banco("BANCO BICA S.A.", 0.24, 0.24)], 100_000, 45)).toEqual([]);
  });

  it("un tramo sin plazo vale solo para 30 días", () => {
    const voii = banco("BANCO VOII S.A.", 0.23, 0.23, [{ plazoMinDias: null, plazoMaxDias: null, tna: 0.23 }]);
    expect(opcionesPlazoFijo([voii], 100_000, 30)).toHaveLength(1);
    expect(opcionesPlazoFijo([voii], 100_000, 90)).toHaveLength(0);
  });

  it("separa las variantes de un mismo banco", () => {
    const planes = ["Plan One", "Plan Ultra"].map((etiqueta, i) => ({ etiqueta, plazoMinDias: 30, plazoMaxDias: 30, tna: 0.19 + i / 50 }));
    expect(opcionesPlazoFijo([banco("Brubank", 0.21, 0.19, planes)], 100_000, 30).map((o) => o.notas[0])).toEqual([
      "Plan Ultra",
      "Plan One",
    ]);
  });
});

describe("nombreEntidad", () => {
  it.each([
    ["BANCO DE GALICIA Y BUENOS AIRES S.A.", "Banco Galicia"],
    ["BANCO COMAFI SOCIEDAD ANONIMA", "Banco Comafi"],
    ["INDUSTRIAL AND COMMERCIAL BANK OF CHINA (ARGENTINA) S.A.U.", "ICBC"],
    ["REBA COMPAÑIA FINANCIERA S.A.", "Reba"],
    ["BANCO DEL SOL S.A.", "Banco del Sol"],
    ["UALA PLUS 2", "Ualá Plus 2"],
    ["Cocos", "Cocos"],
  ])("%s → %s", (original, esperado) => expect(nombreEntidad(original)).toBe(esperado));
});
