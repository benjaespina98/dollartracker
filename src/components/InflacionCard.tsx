import type { ReactNode } from "react";
import type { SeriePunto } from "../hooks/useHistorico";
import { acumuladoDelAnio, interanual, mesDelDato } from "../lib/economia";
import { porcentaje } from "../lib/format";
import BarrasMensuales from "./BarrasMensuales";
import CalculadoraInflacion from "./CalculadoraInflacion";
import CardShell, { type CardStatus } from "./CardShell";
import { OfflineTag } from "./CardMeta";
import DetalleInflacion from "./DetalleInflacion";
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
  const anual = data ? interanual(data) : null;
  const delAnio = data ? acumuladoDelAnio(data) : null;
  const formatear = (valor: number | null) => (valor === null ? "sin dato" : porcentaje(valor, 1));
  const offline = status === "stale" && (
    <OfflineTag
      title="No se pudo actualizar; este es el último valor guardado en este dispositivo"
      savedAt={savedAt}
    />
  );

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
      historicoPropio={
        data && data.length >= 2
          ? {
              mini: <BarrasMensuales serie={data} />,
              fila: <BarrasMensuales serie={data} decorativa />,
              detalle: <DetalleInflacion serie={data} />,
              nombreDetalle: "Histórico",
              calculadora: (
                <>
                  {offline && <div className="quoteMeta">{offline}</div>}
                  <CalculadoraInflacion serie={data} />
                </>
              ),
            }
          : undefined
      }
      formatValor={(valor) => porcentaje(valor, 1)}
      shareText={ultimo ? `Inflación de ${mes!.toLowerCase()}: ${texto} — DollarTracker` : null}
      info={
        <>
          <p>
            Cuánto subieron los precios al consumidor (IPC) en el mes indicado respecto del mes anterior. La mide el
            INDEC y se publica a mediados del mes siguiente.
          </p>
          <p>
            La interanual (últimos 12 meses) y el acumulado del año se calculan componiendo los datos mensuales, que
            vienen redondeados: pueden diferir en una décima de lo publicado.
          </p>
          <p>
            La calculadora acumula la inflación desde el mes siguiente al que elegís hasta el último publicado. Es una
            referencia: los datos comparables empiezan en 2017.
          </p>
          <InfoFicha fuente="ArgentinaDatos (dato del INDEC)" referencia="% mensual" referenciaLabel="Unidad" />
        </>
      }
      fila={{
        valor: ultimo && <span className="quoteRow__precio">{texto}</span>,
        detalle: mes,
        chip:
          offline ||
          (previo && (
            <span className="brechaTag">
              {mesDelDato(previo.fecha).slice(0, 3)}: {porcentaje(previo.valor, 1)}
            </span>
          )),
      }}
      meta={
        <>
          {offline}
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
          <dl className="inflacionResumen">
            <div>
              <dt>Interanual</dt>
              <dd>{formatear(anual)}</dd>
            </div>
            <div>
              <dt>Acumulado {ultimo.fecha.slice(0, 4)}</dt>
              <dd>{formatear(delAnio)}</dd>
            </div>
          </dl>
        </div>
      )}
    </CardShell>
  );
}
