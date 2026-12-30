export const PLAZO_FIJO_URL = "https://api.argentinadatos.com/v1/finanzas/tasas/plazoFijo";
/**
 * Cuentas y billeteras en pesos. Se usa esta serie y no `/finanzas/rendimientos`
 * porque aquella es casi toda cripto y dólares, y no trae topes ni condiciones.
 */
export const BILLETERAS_URL = "https://api.argentinadatos.com/v1/finanzas/fci/otros/ultimo";

/**
 * Una tasa de billetera sin novedades hace más de una semana se descarta. La
 * fuente la actualiza todos los días: siete toleran un feriado largo o una caída
 * de la fuente, y dejan afuera las que quedaron abandonadas.
 */
export const DIAS_DE_VIGENCIA = 7;

/** Plazo y monto de referencia: los que informa el BCRA para comparar bancos. */
export const DIAS_REFERENCIA = 30;
export const MONTO_REFERENCIA = 100_000;

interface TramoPlazoFijo {
  montoMinimo?: number | null;
  montoMaximo?: number | null;
  plazoMinDias?: number | null;
  plazoMaxDias?: number | null;
  /** Fracción: 0,215 es 21,5% */
  tna: number;
  /** Variante del mismo banco ("Plan Ultra") */
  etiqueta?: string | null;
}

export interface PlazoFijo {
  entidad: string;
  tnaClientes: number | null;
  /** 0 cuando el banco no la ofrece a quien no es cliente */
  tnaNoClientes: number | null;
  tasas?: TramoPlazoFijo[] | null;
}

export interface Billetera {
  fondo: string;
  /** Fracciones */
  tna: number;
  tea: number;
  /** Saldo máximo que rinde; 0 si la fuente no informa uno */
  tope: number;
  fecha: string;
  condicionesCorto?: string | null;
  /** 0 y 0 cuando la plata no queda inmovilizada */
  plazoMinDias?: number | null;
  plazoMaxDias?: number | null;
}

/** Una alternativa ya resuelta para un monto y un plazo. */
export interface Opcion {
  id: string;
  nombre: string;
  /** Tasa efectiva anual, como fracción */
  tea: number;
  /** Saldo máximo que rinde; null si no hay */
  tope: number | null;
  /** Condiciones que trae el dato */
  notas: string[];
}

const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const esNumero = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const esNumeroONada = (v: unknown) => v == null || esNumero(v);

export function esListaPlazoFijo(datos: unknown): datos is PlazoFijo[] {
  return (
    Array.isArray(datos) &&
    datos.length > 0 &&
    datos.every(
      (b: unknown) =>
        esObjeto(b) &&
        typeof b.entidad === "string" &&
        esNumeroONada(b.tnaClientes) &&
        esNumeroONada(b.tnaNoClientes) &&
        (b.tasas == null || (Array.isArray(b.tasas) && b.tasas.every((t: unknown) => esObjeto(t) && esNumero(t.tna))))
    )
  );
}

export function esListaBilleteras(datos: unknown): datos is Billetera[] {
  return (
    Array.isArray(datos) &&
    datos.length > 0 &&
    datos.every(
      (b: unknown) =>
        esObjeto(b) &&
        typeof b.fondo === "string" &&
        typeof b.fecha === "string" &&
        esNumero(b.tna) &&
        esNumero(b.tea) &&
        esNumero(b.tope)
    )
  );
}

/**
 * Belo figura entre las cuentas en pesos, pero la misma fuente publica esa tasa
 * en `/finanzas/rendimientos` bajo ARGT, un criptopeso: no es un saldo en pesos.
 */
const EN_CRIPTOPESOS = new Set(["BELO"]);

/** Cuentas que la fuente marca como exclusivas de empresas: una persona no puede abrirlas. */
const SOLO_EMPRESAS = /solo (para )?personas jur[ií]dicas/i;

/** Las billeteras en pesos para personas que rinden algo y tienen un dato reciente respecto de `hoy` ("2026-12-29"). */
export function billeterasVigentes(lista: Billetera[], hoy: string): Billetera[] {
  const corte = new Date(Date.parse(`${hoy}T00:00:00Z`) - DIAS_DE_VIGENCIA * 86_400_000).toISOString().slice(0, 10);
  return lista.filter(
    (b) => b.fecha >= corte && b.tna > 0 && !EN_CRIPTOPESOS.has(b.fondo) && !SOLO_EMPRESAS.test(b.condicionesCorto ?? "")
  );
}

// ── Nombres ────────────────────────────────────────────────────────────────

/** Razones sociales que nadie usa para nombrar al banco. */
const NOMBRES: Record<string, string> = {
  "BANCO DE LA NACION ARGENTINA": "Banco Nación",
  "BANCO DE GALICIA Y BUENOS AIRES": "Banco Galicia",
  "BANCO BBVA ARGENTINA": "BBVA",
  "BANCO SANTANDER ARGENTINA": "Santander",
  "BANCO DE LA PROVINCIA DE BUENOS AIRES": "Banco Provincia",
  "INDUSTRIAL AND COMMERCIAL BANK OF CHINA (ARGENTINA)": "ICBC",
  "BANCO DE LA CIUDAD DE BUENOS AIRES": "Banco Ciudad",
  "BANCO CREDICOOP COOPERATIVO LIMITADO": "Banco Credicoop",
  "BANCO DE LA PROVINCIA DE CORDOBA": "Banco de Córdoba",
  "CRÉDITO REGIONAL COMPAÑÍA FINANCIERA": "Crédito Regional",
  "REBA COMPAÑIA FINANCIERA": "Reba",
  BNA: "Banco Nación",
};
const PALABRAS: Record<string, string> = { UALA: "Ualá", CMF: "CMF", IOL: "IOL", DE: "de", DEL: "del", LA: "la" };

/** "BANCO COMAFI SOCIEDAD ANONIMA" → "Banco Comafi". Lo que ya viene en minúsculas no se toca. */
export function nombreEntidad(original: string): string {
  const limpio = original.replace(/\s+(S\.A\.(U\.)?|SOCIEDAD AN[OÓ]NIMA)$/i, "").trim();
  if (NOMBRES[limpio]) return NOMBRES[limpio];
  if (limpio !== limpio.toUpperCase()) return limpio;
  return limpio
    .split(" ")
    .map((p) => PALABRAS[p] ?? p.charAt(0) + p.slice(1).toLowerCase())
    .join(" ");
}

// ── Cálculo ────────────────────────────────────────────────────────────────

/**
 * TNA → TEA, la medida común de toda la tarjeta. La TNA no dice cada cuánto se
 * cobra: a igual TNA, una cuenta que paga todos los días rinde más que un plazo
 * fijo que paga al final. La TEA lo incluye, suponiendo que se reinvierte.
 */
export function teaDesdeTna(tna: number, dias: number): number {
  return (1 + (tna * dias) / 365) ** (365 / dias) - 1;
}

/**
 * Ganancia en pesos en `dias`. En un plazo fijo da exactamente el interés del
 * banco (monto × TNA × días / 365), porque su TEA se calculó con ese mismo plazo.
 */
export function ganancia({ tea, tope }: Pick<Opcion, "tea" | "tope">, monto: number, dias: number): number {
  const saldo = tope === null ? monto : Math.min(monto, tope);
  return saldo * ((1 + tea) ** (dias / 365) - 1);
}

const porTea = (a: Opcion, b: Opcion) => b.tea - a.tea || a.nombre.localeCompare(b.nombre, "es");

/** Las filas idénticas de la fuente se muestran una vez; llega ordenada, así que queda la mejor. */
function sinRepetidas(opciones: Opcion[]): Opcion[] {
  const vistas = new Set<string>();
  return opciones.filter(({ id }) => !vistas.has(id) && vistas.add(id));
}

const enRango = (valor: number, min?: number | null, max?: number | null) =>
  valor >= (min ?? 0) && valor <= (max ?? Infinity);

/**
 * Los plazos fijos con tasa publicada para ese monto y ese plazo, de mayor a
 * menor. Un banco sin tasa para ese plazo no aparece: no se estima ninguna.
 */
export function opcionesPlazoFijo(bancos: PlazoFijo[], monto: number, dias: number): Opcion[] {
  // Los tramos terminan en pesos enteros (2.999.999 y sigue en 3.000.000)
  const entero = Math.floor(monto);
  const opciones = bancos.flatMap((banco): Opcion[] => {
    const nombre = nombreEntidad(banco.entidad);
    const clientes = banco.tnaClientes ?? 0;
    const noClientes = banco.tnaNoClientes ?? 0;
    const soloClientes = noClientes === 0 ? ["Tasa para clientes"] : [];
    const crear = (tna: number, notas: string[]): Opcion => ({
      id: [nombre, ...notas].join("|"),
      nombre,
      tea: teaDesdeTna(tna, dias),
      tope: null,
      notas,
    });

    // Un tramo sin ningún plazo vale para el de referencia, el de toda la serie
    const tramos = (banco.tasas ?? []).filter(
      (t) =>
        t.tna > 0 &&
        enRango(entero, t.montoMinimo, t.montoMaximo) &&
        (t.plazoMinDias == null && t.plazoMaxDias == null
          ? dias === DIAS_REFERENCIA
          : enRango(dias, t.plazoMinDias, t.plazoMaxDias))
    );
    if (tramos.length > 0) {
      return tramos.map((t) => crear(t.tna, [...(t.etiqueta ? [t.etiqueta] : []), ...soloClientes]));
    }

    if (dias !== DIAS_REFERENCIA) return [];
    if (noClientes > 0) {
      const distinta = clientes > 0 && clientes !== noClientes;
      return [
        crear(noClientes, distinta ? ["Si no sos cliente"] : []),
        ...(distinta ? [crear(clientes, ["Tasa para clientes"])] : []),
      ];
    }
    return clientes > 0 ? [crear(clientes, soloClientes)] : [];
  });
  return sinRepetidas(opciones.sort(porTea));
}

/**
 * "de $750.001 hasta $2.250.000", "Entre $30.000 y $1.000.000": el saldo desde
 * el que vale la tasa, que la fuente solo da en el texto. null si no lo dice así.
 */
function saldoMinimo(condicion: string): number | null {
  const encontrado = /^(?:de|desde|entre) \$\s?([\d.]+)/i.exec(condicion);
  return encontrado ? Number(encontrado[1].replace(/\./g, "")) : null;
}

/**
 * Las billeteras de mayor a menor. Con `monto` y `dias` quedan solo las que
 * valen para ese caso: las que inmovilizan la plata, si coincide el plazo, y las
 * que se definen por un rango de saldo, si el monto está adentro.
 */
export function opcionesBilleteras(lista: Billetera[], caso?: { monto: number; dias: number }): Opcion[] {
  const opciones = lista
    .filter((b) => {
      if (!caso) return true;
      if (b.plazoMaxDias && !enRango(caso.dias, b.plazoMinDias, b.plazoMaxDias)) return false;
      const minimo = saldoMinimo(b.condicionesCorto?.trim() ?? "");
      return minimo === null || enRango(Math.floor(caso.monto), minimo, b.tope || null);
    })
    .map((b): Opcion => {
      const condicion = b.condicionesCorto?.trim().replace(/\.$/, "") ?? "";
      const nombre = nombreEntidad(b.fondo);
      const tope = b.tope > 0 ? b.tope : null;
      return {
        id: nombre,
        nombre,
        tea: b.tea > 0 ? b.tea : teaDesdeTna(b.tna, 1),
        tope,
        notas: condicion ? [condicion.charAt(0).toUpperCase() + condicion.slice(1)] : [],
      };
    });
  return sinRepetidas(opciones.sort(porTea));
}
