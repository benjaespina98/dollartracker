import { useMemo, type ReactNode } from "react";
import { convertir, formatearMoneda, type MonedaOrigen } from "../lib/conversion";
import { cierreAnterior } from "../lib/fechas";
import { formatearFechaHora, formatearHora, pesos, porcentaje } from "../lib/format";
import { tieneHistorico, useHistoricoDolar } from "../hooks/useHistorico";
import type { Cotizacion } from "../types";
import CardShell, { type CardStatus } from "./CardShell";
import ValorAnimado from "./ValorAnimado";
import { InfoFicha } from "./InfoFicha";
import { BrechaBadge, HoraDato, OfflineTag, Variacion } from "./CardMeta";

interface Props {
  /** Clave de la casa en DolarAPI; también es el slug del histórico */
  casa: string;
  label: string;
  /** Nombre completo, para el tooltip y los lectores de pantalla */
  nombre: string;
  /** Qué representa esta cotización: metodología/mercado, específico de la casa (ver config/cards) */
  descripcion: ReactNode;
  icon: ReactNode;
  accent: string;
  data: Cotizacion | null;
  status: CardStatus;
  /** Date.now() de cuando se guardó el dato que se está mostrando, para el "hace X min" del aviso offline */
  savedAt: number | null;
  /** Monto tipeado en la barra conversora, null si está vacía */
  monto: number | null;
  origen: MonedaOrigen;
  /** % de brecha contra el dólar oficial; null/undefined en las casas que no la muestran (ver config/cards) */
  brecha?: number | null;
  favorito: boolean;
  onToggleFavorito: () => void;
}

export default function QuoteCard({
  casa,
  label,
  nombre,
  descripcion,
  icon,
  accent,
  data,
  status,
  savedAt,
  monto,
  origen,
  brecha,
  favorito,
  onToggleFavorito,
}: Props) {
  const historico = useHistoricoDolar(casa);
  const conHistorico = tieneHistorico(casa);

  // La variación se mide siempre contra el último cierre previo a hoy, igual
  // que la que Twelve Data calcula para los mercados. Euro y real no tienen
  // serie en ArgentinaDatos: ahí no se muestra badge, en vez del "0,00%" que
  // salía antes por comparar contra el valor de hace cinco minutos.
  const cierrePrevio = useMemo(() => cierreAnterior(historico), [historico]);

  const variacion =
    data && cierrePrevio && cierrePrevio.valor !== 0
      ? ((data.venta - cierrePrevio.valor) / cierrePrevio.valor) * 100
      : null;

  // Con monto cargado la tarjeta deja de mostrar compra/venta y pasa a
  // responder "cuánto me dan": es el modo conversión. Devuelve null cuando
  // esta tarjeta no aplica al origen elegido (escribiste euros y esta es una
  // tarjeta de dólar): ahí seguimos con compra/venta.
  const convertido =
    data && monto !== null ? convertir(monto, origen, data.moneda, data.compra, data.venta) : null;

  const actualizado = data ? new Date(data.fechaActualizacion) : null;

  const tituloVariacion = cierrePrevio
    ? `Variación de la venta contra el cierre del ${cierrePrevio.fecha
        .split("-")
        .reverse()
        .slice(0, 2)
        .join("/")} (${pesos.format(cierrePrevio.valor)})`
    : "";
  const tituloOffline = actualizado
    ? `No se pudo actualizar; este es el último valor guardado en este dispositivo, del ${formatearFechaHora(actualizado)} hs`
    : "";

  return (
    <CardShell
      label={label}
      nombre={nombre}
      icon={icon}
      accent={accent}
      status={status}
      hayDatos={!!data}
      skeletonBlocks={2}
      favorito={favorito}
      onToggleFavorito={onToggleFavorito}
      serie={historico}
      conGrafico={conHistorico}
      formatValor={(valor) => pesos.format(valor)}
      shareText={
        data
          ? `${nombre}: compra ${pesos.format(data.compra)} · venta ${pesos.format(data.venta)} — DollarTracker`
          : null
      }
      info={
        <>
          <p>{descripcion}</p>
          {conHistorico ? (
            <p>
              El gráfico muestra el valor de venta al cierre de cada día (fuente: ArgentinaDatos), con el mínimo y
              el máximo del período elegido.
            </p>
          ) : (
            <p className="infoAclaracion">DolarAPI no publica una serie histórica diaria para esta cotización.</p>
          )}
          {/* "Par" en notación estándar (precio de 1 unidad de la divisa en pesos): evita
              que la fila "Moneda" se lea como si compra/venta estuvieran en esa divisa,
              cuando en realidad siempre están expresadas en pesos argentinos. */}
          <InfoFicha fuente="DolarAPI" referencia={`${data?.moneda ?? "USD"}/ARS`} moneda="ARS" />
        </>
      }
      fila={{
        valor:
          data &&
          (convertido !== null ? (
            <span className="quoteRow__precio">{formatearMoneda(convertido.valor, convertido.moneda)}</span>
          ) : (
            <ValorAnimado className="quoteRow__precio" valor={data.venta} texto={pesos.format(data.venta)} />
          )),
        // Sin popup (euro y real) la compra no tendría dónde verse: va acá.
        detalle:
          data &&
          (convertido !== null
            ? `a ${pesos.format(convertido.tasa)} (${convertido.punta})`
            : !conHistorico
              ? `Compra ${pesos.format(data.compra)}`
              : brecha != null
                ? `Brecha ${brecha > 0 ? "+" : ""}${porcentaje(brecha, 1)}`
                : actualizado
                  ? `${formatearHora(actualizado)} hs`
                  : null),
        chip:
          status === "stale" && actualizado ? (
            <OfflineTag title={tituloOffline} savedAt={savedAt} />
          ) : status !== "stale" && variacion !== null && cierrePrevio ? (
            <Variacion valor={variacion} texto={porcentaje(Math.abs(variacion))} title={tituloVariacion} />
          ) : null,
      }}
      meta={
        <>
          {status === "stale" && actualizado && (
            <OfflineTag
              title={tituloOffline}
              savedAt={savedAt}
            />
          )}
          {status !== "stale" && variacion !== null && cierrePrevio && (
            <Variacion
              valor={variacion}
              texto={porcentaje(Math.abs(variacion))}
              title={tituloVariacion}
            />
          )}
          {brecha != null && (
            <BrechaBadge
              valor={brecha}
              title={`Brecha entre ${nombre.toLowerCase()} y el dólar oficial`}
            />
          )}
          {actualizado && (
            <HoraDato
              texto={`${formatearHora(actualizado)} hs`}
              title={`DolarAPI informó este valor el ${formatearFechaHora(actualizado)} hs. No todas las cotizaciones se actualizan a la misma frecuencia.`}
            />
          )}
        </>
      }
    >
      {data &&
        (convertido !== null ? (
          <div className="convertedBlock">
            <span className="convertedBlock__value">{formatearMoneda(convertido.valor, convertido.moneda)}</span>
            <span className="convertedBlock__rate">
              a {pesos.format(convertido.tasa)} ({convertido.punta})
            </span>
          </div>
        ) : (
          <div className="quotePrices">
            <div className="quotePriceBlock">
              <span className="quotePriceLabel">Compra</span>
              <ValorAnimado className="quotePriceValue" valor={data.compra} texto={pesos.format(data.compra)} />
            </div>
            <div className="quotePriceBlock quotePriceBlock--venta">
              <span className="quotePriceLabel">Venta</span>
              <ValorAnimado
                className="quotePriceValue quotePriceValue--accent"
                valor={data.venta}
                texto={pesos.format(data.venta)}
              />
            </div>
          </div>
        ))}
    </CardShell>
  );
}
