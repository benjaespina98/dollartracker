import { useInstalacion } from "../hooks/useInstalacion";
import { BrandMark } from "./icons";

const GUIAS = [
  {
    plataforma: "iphone",
    titulo: "En iPhone",
    navegador: "Safari",
    pasos: [
      <>
        Tocá <strong>Compartir</strong>. Si no lo ves, está en el menú <strong>···</strong>
      </>,
      <>
        Elegí <strong>Agregar a inicio</strong>
      </>,
      <>
        Confirmá con <strong>Agregar</strong>
      </>,
    ],
  },
  {
    plataforma: "android",
    titulo: "En Android",
    navegador: "Chrome",
    pasos: [
      <>
        Abrí el menú <strong>⋮</strong>, arriba a la derecha
      </>,
      <>
        Elegí <strong>Instalar app</strong> o <strong>Agregar a pantalla principal</strong>
      </>,
      <>
        Confirmá con <strong>Instalar</strong>
      </>,
    ],
  },
];

/** Cómo dejar DollarTracker como app. En el celular muestra solo los pasos de ese sistema; ya instalada, nada. */
export default function Instalar() {
  const { plataforma, embebido, instalada, instalar } = useInstalacion();
  if (instalada) return null;

  const guias = GUIAS.filter((g) => plataforma === "escritorio" || g.plataforma === plataforma);

  return (
    <section className="instalar" aria-labelledby="instalar-titulo">
      <div className="instalar__intro">
        <BrandMark size={56} className="instalar__icono" />
        <h2 className="instalar__titulo" id="instalar-titulo">
          Llevala como app
        </h2>
        <p className="instalar__texto">
          Agregala a la pantalla de inicio y abrí las cotizaciones de un toque. No pasa por ninguna tienda y, sin
          conexión, te muestra el último dato guardado.
        </p>
        {instalar && (
          <button type="button" className="shareChip instalar__boton" onClick={instalar}>
            Instalar DollarTracker
          </button>
        )}
      </div>

      <div className="instalar__guias">
        {guias.map((g) => (
          <div key={g.plataforma} className="instalar__guia">
            <h3 className="instalar__subtitulo">
              {g.titulo} <span>desde {g.navegador}</span>
            </h3>
            {embebido && (
              <p className="instalar__aviso">
                Estás en el navegador de otra app. Primero abrí esta página en {g.navegador}, desde el menú de arriba.
              </p>
            )}
            <ol className="instalar__pasos">
              {g.pasos.map((paso, i) => (
                <li key={i}>
                  <span>{paso}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
