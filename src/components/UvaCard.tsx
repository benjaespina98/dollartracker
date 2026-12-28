import { useMemo, type ReactNode } from "react";
import type { SeriePunto } from "../hooks/useHistorico";
import { hastaHoy } from "../lib/economia";
import { cierreAnterior, hoyEnArgentina } from "../lib/fechas";
import { fechaDelDia, formatearDiaMes, pesos, porcentaje } from "../lib/format";
import CardShell, { type CardStatus } from "./CardShell";
import { HoraDato, OfflineTag, Variacion } from "./CardMeta";
import { InfoFicha } from "./InfoFicha";
import ValorAnimado from "./ValorAnimado";

interface Props {
  icon: ReactNode;
  accent: string;
  /** Serie diaria, incluidos los valores ya publicados para días futuros */
  data: SeriePunto[] | null;
  status: CardStatus;
  savedAt: number | null;
  favorito: boolean;
  onToggleFavorito: () => void;
}

export default function UvaCard({ icon, accent, data, status, savedAt, favorito, onToggleFavorito }: Props) {
  const hoy = hoyEnArgentina();
  const serie = useMemo(() => (data ? hastaHoy(data, hoy) : null), [data, hoy]);
  const actual = serie?.at(-1) ?? null;
  const previo = cierreAnterior(serie, hoy);

  const variacion = actual && previo && previo.valor !== 0 ? ((actual.valor - previo.valor) / previo.valor) * 100 : null;
  const fecha = actual ? formatearDiaMes(fechaDelDia(actual.fecha)) : null;
  const tituloVariacion = previo
    ? `Variación contra el valor del ${formatearDiaMes(fechaDelDia(previo.fecha))} (${pesos.format(previo.valor)})`
    : "";
  const tituloOffline = `No se pudo actualizar; este es el último valor guardado en este dispositivo`;

  const chip =
    status === "stale" ? (
      <OfflineTag title={tituloOffline} savedAt={savedAt} />
    ) : variacion !== null ? (
      <Variacion valor={variacion} texto={porcentaje(Math.abs(variacion))} title={tituloVariacion} />
    ) : null;

  return (
    <CardShell
      label="UVA"
      nombre="Unidad de Valor Adquisitivo (UVA)"
      icon={icon}
      accent={accent}
      status={status}
      hayDatos={!!actual}
      favorito={favorito}
      onToggleFavorito={onToggleFavorito}
      serie={serie}
      formatValor={(valor) => pesos.format(valor)}
      shareText={actual ? `UVA: ${pesos.format(actual.valor)} (${fecha}) — DollarTracker` : null}
      info={
        <>
          <p>
            Unidad de cuenta que publica el Banco Central y se ajusta todos los días según la inflación. Se usa en
            préstamos hipotecarios y plazos fijos UVA. Acá ves el valor que corresponde a hoy.
          </p>
          <InfoFicha fuente="ArgentinaDatos (dato del BCRA)" referencia="Pesos por UVA" referenciaLabel="Unidad" />
        </>
      }
      fila={{
        valor: actual && (
          <ValorAnimado className="quoteRow__precio" valor={actual.valor} texto={pesos.format(actual.valor)} />
        ),
        detalle: fecha && `Valor del ${fecha}`,
        chip,
      }}
      meta={
        <>
          {chip}
          {fecha && <HoraDato texto={fecha} title={`Valor que corresponde al ${actual!.fecha}`} />}
        </>
      }
    >
      {actual && (
        <div className="riesgoBlock">
          <div className="riesgoBlock__row">
            <ValorAnimado className="riesgoBlock__value" valor={actual.valor} texto={pesos.format(actual.valor)} />
          </div>
        </div>
      )}
    </CardShell>
  );
}
