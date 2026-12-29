import { useMemo, type ReactNode } from "react";
import type { ResourceEntry } from "../hooks/useResource";
import { fechaDelDia, formatearDiaMes, porcentaje, textoTope } from "../lib/format";
import {
  DIAS_REFERENCIA,
  MONTO_REFERENCIA,
  opcionesBilleteras,
  opcionesPlazoFijo,
  type Billetera,
  type Opcion,
  type PlazoFijo,
} from "../lib/rendimientos";
import CalculadoraRendimientos from "./CalculadoraRendimientos";
import { HoraDato, OfflineTag } from "./CardMeta";
import CardShell, { type CardStatus } from "./CardShell";
import DetalleRendimientos from "./DetalleRendimientos";
import { InfoFicha } from "./InfoFicha";

interface Props {
  icon: ReactNode;
  accent: string;
  plazoFijo: ResourceEntry<PlazoFijo[]>;
  billeteras: ResourceEntry<Billetera[]>;
  favorito: boolean;
  onToggleFavorito: () => void;
}

/** El estado de la tarjeta a partir de sus dos series: con una sola alcanza para mostrarla. */
function combinar(a: ResourceEntry<unknown>, b: ResourceEntry<unknown>): { status: CardStatus; savedAt: number | null } {
  const viejas = [a, b].filter((e) => e.status === "stale");
  if (viejas.length > 0) return { status: "stale", savedAt: Math.min(...viejas.map((e) => e.savedAt ?? Infinity)) };
  const status = [a, b].some((e) => e.status === "loading")
    ? "loading"
    : [a, b].every((e) => e.status === "error")
      ? "error"
      : "ready";
  return { status, savedAt: null };
}

/** "Banco de Comercio y 1 más" cuando varias entidades empatan en la tasa más alta. */
function nombreDeLaMejor(opciones: Opcion[]): string {
  const mejor = opciones[0];
  const empatadas = new Set(opciones.filter((o) => o.tea === mejor.tea).map((o) => o.nombre)).size - 1;
  return empatadas > 0 ? `${mejor.nombre} y ${empatadas} más` : mejor.nombre;
}

export default function RendimientosCard({ icon, accent, plazoFijo, billeteras, favorito, onToggleFavorito }: Props) {
  const bancos = useMemo(
    () => (plazoFijo.data ? opcionesPlazoFijo(plazoFijo.data, MONTO_REFERENCIA, DIAS_REFERENCIA) : []),
    [plazoFijo.data]
  );
  const cuentas = useMemo(() => (billeteras.data ? opcionesBilleteras(billeteras.data) : []), [billeteras.data]);

  const { status: combinado, savedAt } = combinar(plazoFijo, billeteras);
  const hayDatos = bancos.length > 0 || cuentas.length > 0;
  // Las dos fuentes respondieron pero no quedó ninguna tasa vigente
  const status = !hayDatos && combinado !== "loading" ? "error" : combinado;

  const grupos = [
    { titulo: `Plazo fijo a ${DIAS_REFERENCIA} días`, corto: "Plazo fijo", opciones: bancos },
    { titulo: "Billetera", corto: "Billetera", opciones: cuentas },
  ].map((g) => ({
    ...g,
    tasa: g.opciones.length > 0 ? porcentaje(g.opciones[0].tea * 100, 1) : null,
    nombre: g.opciones.length > 0 ? nombreDeLaMejor(g.opciones) : null,
  }));
  const conDato = grupos.filter((g) => g.tasa !== null);
  const [principal, segundo] = conDato;

  const fecha = billeteras.data?.length
    ? formatearDiaMes(fechaDelDia(billeteras.data.reduce((max, b) => (b.fecha > max ? b.fecha : max), "")))
    : null;
  const offline = status === "stale" && (
    <OfflineTag
      title="No se pudo actualizar; estas son las últimas tasas guardadas en este dispositivo"
      savedAt={savedAt}
    />
  );

  return (
    <CardShell
      label="Rendimientos"
      nombre="Rendimientos en pesos"
      icon={icon}
      accent={accent}
      status={status}
      hayDatos={hayDatos}
      favorito={favorito}
      onToggleFavorito={onToggleFavorito}
      serie={null}
      conGrafico={false}
      historicoPropio={{
        mini: null,
        fila: null,
        detalle: (
          <DetalleRendimientos
            bancos={plazoFijo.data}
            billeteras={billeteras.data}
            consultado={plazoFijo.savedAt}
          />
        ),
        nombreDetalle: "Tasas",
        calculadora: (
          <>
            {offline && <div className="quoteMeta">{offline}</div>}
            <CalculadoraRendimientos bancos={plazoFijo.data} billeteras={billeteras.data} />
          </>
        ),
      }}
      alAbrir="ver todas las tasas y calcular"
      formatValor={(valor) => porcentaje(valor, 1)}
      shareText={
        hayDatos
          ? `Tasas más altas en pesos (TEA): ${conDato
              .map((g) => `${g.titulo.toLowerCase()}, ${g.tasa} en ${g.nombre}`)
              .join("; ")} — DollarTracker`
          : null
      }
      info={
        <>
          <p>
            La tasa más alta publicada para un plazo fijo en pesos a {DIAS_REFERENCIA} días y para una cuenta o billetera
            que paga por el saldo. Adentro está la lista completa.
          </p>
          <p>
            Todo se muestra en TEA, la tasa efectiva anual: lo que rinde en un año si se reinvierte lo ganado. Los avisos
            suelen mostrar la TNA, que es más baja y no se puede comparar entre un plazo fijo y una cuenta que paga todos
            los días.
          </p>
          <p>
            La calculadora estima la ganancia en pesos, sin contar el monto inicial. En las billeteras supone que la tasa
            no cambia y que lo ganado queda en la cuenta; si hay un tope, calcula solo hasta ahí. Del plazo fijo aparecen
            los bancos que informan una tasa para ese plazo y ese monto.
          </p>
          <p>
            Es información, no una recomendación. No incluye fondos comunes, como los que usan algunas billeteras: no
            tienen una tasa fijada de antemano.
          </p>
          <InfoFicha
            fuente="ArgentinaDatos (plazo fijo: dato del BCRA)"
            referencia="% TEA, en pesos"
            referenciaLabel="Unidad"
          />
        </>
      }
      fila={{
        valor: principal && <span className="quoteRow__precio">{principal.tasa} TEA</span>,
        detalle: principal && `${principal.corto}: ${principal.opciones[0].nombre}`,
        chip: offline || (segundo && <span className="brechaTag">{`${segundo.nombre}: ${segundo.tasa}`}</span>),
      }}
      meta={
        <>
          {offline}
          {fecha && <HoraDato texto={fecha} title="Fecha del dato de las billeteras" />}
        </>
      }
    >
      <dl className="rendimientosResumen">
        {grupos.map((g) => (
          <div key={g.titulo}>
            <dt>{g.titulo}</dt>
            {g.tasa ? (
              <>
                <dd className="rendimientosResumen__tasa">
                  {g.tasa} <span>TEA</span>
                </dd>
                <dd>
                  {g.nombre}
                  {g.opciones[0].tope !== null && ` · ${textoTope(g.opciones[0].tope)}`}
                </dd>
              </>
            ) : (
              <dd>Sin dato</dd>
            )}
          </div>
        ))}
      </dl>
    </CardShell>
  );
}
