import type { MouseEvent } from "react";
import { HOME, PAGINAS } from "../config/paginas";
import { BrandMark } from "./icons";

interface Props {
  /** Página de cotización abierta; null en la portada */
  slugActual: string | null;
  onNavegar: (ruta: string) => (e: MouseEvent<HTMLAnchorElement>) => void;
}

const FUENTES = [
  { nombre: "DolarAPI", url: "https://dolarapi.com", datos: "Dólar, euro y real" },
  {
    nombre: "ArgentinaDatos",
    url: "https://argentinadatos.com",
    datos: "Riesgo país, inflación, UVA, feriados e históricos",
  },
  {
    nombre: "Banco Central (BCRA)",
    url: "https://www.bcra.gob.ar/apis-banco-central/",
    datos: "Oro y plata",
  },
];

export default function Pie({ slugActual, onNavegar }: Props) {
  return (
    <footer className="footer">
      <div className="footer__cuerpo">
        <div className="footerInfo">
          <div className="footerBrand">
            <BrandMark size={22} className="footerBrand__mark" />
            <span className="footerBrand__name">
              DollarTracker<sup>™</sup>
            </span>
          </div>
          {!slugActual && <p className="footerNote">{HOME.parrafos.join(" ")}</p>}
        </div>

        <div className="footerFuentes">
          <h2 className="footer__titulo">Fuentes de los datos</h2>
          <ul>
            {FUENTES.map((f) => (
              <li key={f.nombre} className="footerNote">
                <a href={f.url} target="_blank" rel="noopener">
                  {f.nombre}
                </a>
                <span>{f.datos}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <nav className="footerNav" aria-label="Cotizaciones">
        {slugActual && (
          <a href="/" onClick={onNavegar("/")}>
            Inicio
          </a>
        )}
        {PAGINAS.map((p) => (
          <a
            key={p.slug}
            href={`/${p.slug}`}
            aria-current={p.slug === slugActual ? "page" : undefined}
            onClick={onNavegar(`/${p.slug}`)}
          >
            {p.nombre}
          </a>
        ))}
      </nav>

      <div className="footer__base">
        <p className="footerNote">
          Valores de referencia; no constituyen asesoramiento financiero. <a href="/privacidad.html">Privacidad</a>
        </p>
        <a
          className="madeBy"
          href="https://www.instagram.com/200ok.dev/"
          target="_blank"
          rel="noopener"
          aria-label="200ok.dev en Instagram"
        >
          <span className="madeBy__text">made by</span>
          <img className="madeBy__logo madeBy__logo--dark" src="/200ok-logo.svg" alt="200ok.dev" width="149" height="26" loading="lazy" />
          <img className="madeBy__logo madeBy__logo--light" src="/200ok-logo-light.svg" alt="200ok.dev" width="149" height="26" loading="lazy" />
        </a>
      </div>
    </footer>
  );
}
