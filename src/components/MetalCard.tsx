import type { ReactNode } from "react";
import type { SeriePunto } from "../hooks/useHistorico";
import type { ResourceEntry } from "../hooks/useResource";
import { dolares, fechaDelDia, formatearDiaMes, pesosEnteros, porcentaje } from "../lib/format";
import { onzaEnPesos } from "../lib/metales";
import type { Cotizacion } from "../types";
import { HoraDato, OfflineTag, Variacion } from "./CardMeta";
import CardShell, { type CardStatus } from "./CardShell";
import { InfoFicha } from "./InfoFicha";
import ValorAnimado from "./ValorAnimado";

interface Props {
  label: string;
  icon: ReactNode;
  accent: string;
  /** Dólares por onza, un punto por día hábil */
  data: SeriePunto[] | null;
  status: CardStatus;
  savedAt: number | null;
  /** Dólar MEP, para el equivalente en pesos */
  mep: ResourceEntry<Cotizacion> | undefined;
  favorito: boolean;
  onToggleFavorito: () => void;
}

export default function MetalCard({ label, icon, accent, data, status, savedAt, mep, favorito, onToggleFavorito }: Props) {
  const actual = data?.at(-1) ?? null;
  // El dato anterior de la serie y no "el último antes de hoy": un sábado, ese
  // sería el mismo viernes que se está mostrando.
  const previo = data?.at(-2) ?? null;

  const variacion = actual && previo ? ((actual.valor - previo.valor) / previo.valor) * 100 : null;
  const fecha = actual ? formatearDiaMes(fechaDelDia(actual.fecha)) : null;

  const enPesos = onzaEnPesos(actual, mep);
  const textoPesos = enPesos !== null ? pesosEnteros.format(enPesos) : null;
  const sinPesos = !mep || mep.status === "loading" ? "Buscando el MEP" : "Sin MEP al día";

  const chip =
    status === "stale" ? (
      <OfflineTag
        title={`No se pudo actualizar; este es el último valor guardado en este dispositivo, del ${fecha}`}
        savedAt={savedAt}
      />
    ) : variacion !== null && previo ? (
      <Variacion
        valor={variacion}
        texto={porcentaje(Math.abs(variacion))}
        title={`Variación contra el día hábil anterior, ${formatearDiaMes(fechaDelDia(previo.fecha))} (${dolares.format(previo.valor)})`}
      />
    ) : null;

  return (
    <CardShell
      label={label}
      icon={icon}
      accent={accent}
      status={status}
      hayDatos={!!actual}
      favorito={favorito}
      onToggleFavorito={onToggleFavorito}
      serie={data}
      formatValor={(valor) => dolares.format(valor)}
      shareText={
        actual
          ? `${label}: ${dolares.format(actual.valor)} la onza${textoPesos ? `, ${textoPesos} al MEP` : ""} (dato del ${fecha}) — DollarTracker`
          : null
      }
      info={
        <>
          <p>
            Cuánto vale una onza de {label.toLowerCase()} en dólares. La onza que se usa para los metales pesa 31,1 gramos.
          </p>
          <p>
            Es un valor de referencia internacional que publica el Banco Central (BCRA), con un dato por día hábil. No es
            el precio al que se compra una joya, una moneda o un lingote.
          </p>
          <p>
            El valor en pesos lo calculamos multiplicando la onza por el dólar MEP para la venta. Si no hay un MEP actualizado,
            no se muestra.
          </p>
          <InfoFicha fuente="Banco Central de la República Argentina (BCRA)" referencia="Dólares por onza" referenciaLabel="Unidad" />
        </>
      }
      fila={{
        valor: actual && (
          <ValorAnimado className="quoteRow__precio" valor={actual.valor} texto={dolares.format(actual.valor)} />
        ),
        // El aviso de sin conexión ocupa casi toda la fila: queda lugar solo para la fecha.
        detalle:
          status === "stale" ? (
            fecha
          ) : (
            <>
              {textoPesos ?? sinPesos}
              <br />
              {textoPesos ? `al MEP · ${fecha}` : `Dato ${fecha}`}
            </>
          ),
        chip,
      }}
      meta={
        <>
          {chip}
          {fecha && <HoraDato texto={fecha} title={`Último día hábil publicado por el BCRA: ${fecha}`} />}
        </>
      }
    >
      {actual && (
        <div className="riesgoBlock">
          <div className="riesgoBlock__row">
            <ValorAnimado className="riesgoBlock__value" valor={actual.valor} texto={dolares.format(actual.valor)} />
            <span className="riesgoBlock__unit">la onza</span>
          </div>
          <p className="metalPesos">{textoPesos ? `${textoPesos} al MEP` : sinPesos}</p>
        </div>
      )}
    </CardShell>
  );
}
