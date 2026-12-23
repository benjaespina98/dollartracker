import type { ReactNode } from "react";
import { dolares, formatearFechaHora, formatearHora, porcentaje } from "../lib/format";
import type { SeriePunto } from "../hooks/useHistorico";
import type { MarketQuote } from "../types";
import CardShell, { type CardStatus } from "./CardShell";
import { HoraDato, OfflineTag, Variacion } from "./CardMeta";
import ValorAnimado from "./ValorAnimado";

interface Props {
  label: string;
  icon: ReactNode;
  /** Ticker del ETF que se usa como referencia (se muestra bajo el precio) */
  ticker: string;
  /** Qué sigue este instrumento; se muestra bajo el precio */
  detalle: string;
  accent: string;
  /** Panel de información: descripción, fuente y aclaraciones propias del instrumento */
  info: ReactNode;
  /** Tooltip propio de la variación; por defecto, "contra el cierre anterior" */
  variacionTitle?: string;
  data: MarketQuote | null;
  status: CardStatus;
  /** Date.now() de cuando se guardó el dato que se está mostrando, para el "hace X min" del aviso offline */
  savedAt: number | null;
  /** Serie diaria del símbolo, null mientras carga o si falló */
  historico: SeriePunto[] | null;
  favorito: boolean;
  onToggleFavorito: () => void;
}

export default function MarketCard({
  label,
  icon,
  ticker,
  detalle,
  accent,
  info,
  variacionTitle,
  data,
  status,
  savedAt,
  historico,
  favorito,
  onToggleFavorito,
}: Props) {
  const cierre = data?.marketTime ? new Date(data.marketTime * 1000) : null;

  const tituloOffline = cierre
    ? `No se pudo actualizar; este es el último valor guardado en este dispositivo, del ${formatearFechaHora(cierre)} hs`
    : "No se pudo actualizar; este es el último valor guardado en este dispositivo";
  const tituloVariacion =
    variacionTitle ??
    `Variación contra el cierre anterior${data?.previousClose != null ? ` (${dolares.format(data.previousClose)})` : ""}`;

  return (
    <CardShell
      label={label}
      icon={icon}
      accent={accent}
      status={status}
      hayDatos={!!data}
      favorito={favorito}
      onToggleFavorito={onToggleFavorito}
      serie={historico}
      formatValor={(valor) => dolares.format(valor)}
      shareText={
        data
          ? `${label}: ${dolares.format(data.price)}${
              data.changePercent !== null
                ? ` (${data.changePercent > 0 ? "+" : ""}${porcentaje(data.changePercent)})`
                : ""
            } — DollarTracker`
          : null
      }
      info={info}
      fila={{
        valor: data && <ValorAnimado className="quoteRow__precio" valor={data.price} texto={dolares.format(data.price)} />,
        detalle: ticker,
        chip:
          status === "stale" ? (
            <OfflineTag title={tituloOffline} savedAt={savedAt} />
          ) : data?.changePercent != null ? (
            <Variacion
              valor={data.changePercent}
              texto={porcentaje(Math.abs(data.changePercent))}
              title={tituloVariacion}
            />
          ) : null,
      }}
      meta={
        <>
          {status === "stale" && <OfflineTag title={tituloOffline} savedAt={savedAt} />}
          {status !== "stale" && data?.changePercent != null && (
            <Variacion
              valor={data.changePercent}
              texto={porcentaje(Math.abs(data.changePercent))}
              title={tituloVariacion}
            />
          )}
          {cierre && (
            <HoraDato
              texto={`${formatearHora(cierre)} hs`}
              title={`Último cierre de mercado: ${formatearFechaHora(cierre)} hs`}
            />
          )}
        </>
      }
    >
      {data && (
        <div className="marketPrice">
          <ValorAnimado className="marketPrice__value" valor={data.price} texto={dolares.format(data.price)} />
          <span className="marketPrice__unit" title={detalle}>
            {ticker}
          </span>
        </div>
      )}
    </CardShell>
  );
}
