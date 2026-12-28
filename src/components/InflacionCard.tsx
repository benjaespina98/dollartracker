import type { ReactNode } from "react";
import type { SeriePunto } from "../hooks/useHistorico";
import { mesDelDato } from "../lib/economia";
import { porcentaje } from "../lib/format";
import BarrasMensuales from "./BarrasMensuales";
import CardShell, { type CardStatus } from "./CardShell";
import { OfflineTag } from "./CardMeta";
import { InfoFicha } from "./InfoFicha";

interface Props {
  icon: ReactNode;
  accent: string;
  /** Serie mensual, la más reciente al final */
  data: SeriePunto[] | null;
  status: CardStatus;
  savedAt: number | null;
  favorito: boolean;
  onToggleFavorito: () => void;
}

export default function InflacionCard({ icon, accent, data, status, savedAt, favorito, onToggleFavorito }: Props) {
  const ultimo = data?.at(-1) ?? null;
  const previo = data?.at(-2) ?? null;
  const mes = ultimo ? mesDelDato(ultimo.fecha) : null;
  const texto = ultimo ? porcentaje(ultimo.valor, 1) : null;
  const tituloOffline = "No se pudo actualizar; este es el último valor guardado en este dispositivo";

  return (
    <CardShell
      label="Inflación"
      nombre="Inflación mensual"
      icon={icon}
      accent={accent}
      status={status}
      hayDatos={!!ultimo}
      favorito={favorito}
      onToggleFavorito={onToggleFavorito}
      serie={null}
      conGrafico={false}
      formatValor={(valor) => porcentaje(valor, 1)}
      shareText={ultimo ? `Inflación de ${mes!.toLowerCase()}: ${texto} — DollarTracker` : null}
      info={
        <>
          <p>
            Cuánto subieron los precios al consumidor (IPC) en el mes indicado respecto del mes anterior. La mide el
            INDEC y se publica a mediados del mes siguiente.
          </p>
          <InfoFicha fuente="ArgentinaDatos (dato del INDEC)" referencia="% mensual" referenciaLabel="Unidad" />
        </>
      }
      fila={{
        valor: ultimo && <span className="quoteRow__precio">{texto}</span>,
        detalle: mes,
        chip: status === "stale" ? <OfflineTag title={tituloOffline} savedAt={savedAt} /> : null,
      }}
      meta={
        <>
          {status === "stale" && <OfflineTag title={tituloOffline} savedAt={savedAt} />}
          {previo && (
            <span className="brechaTag">
              {mesDelDato(previo.fecha).split(" ")[0]}: {porcentaje(previo.valor, 1)}
            </span>
          )}
        </>
      }
    >
      {ultimo && (
        <div className="riesgoBlock">
          <div className="riesgoBlock__row">
            <span className="riesgoBlock__value">{texto}</span>
            <span className="riesgoBlock__unit">{mes}</span>
          </div>
        </div>
      )}
      {data && <BarrasMensuales serie={data} />}
    </CardShell>
  );
}
