import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import "./App.css";
import AvisoFeriado from "./components/AvisoFeriado";
import CompartirResumenButton from "./components/CompartirResumenButton";
import Conversor, { type OpcionConversor } from "./components/Conversor";
import { CardInfoButton, CardInfoPanel } from "./components/ExpandedChrome";
import Instalar from "./components/Instalar";
import InflacionCard from "./components/InflacionCard";
import Pie from "./components/Pie";
import UvaCard from "./components/UvaCard";
import { BrandMark, IconBank, IconGlyph, IconIngot, IconPulse, IconSwap, IconTrend } from "./components/icons";
import MarketCard from "./components/MarketCard";
import MetalCard from "./components/MetalCard";
import NetworkBanner from "./components/NetworkBanner";
import PaginaIntro, { type ValorDePagina } from "./components/PaginaIntro";
import QuoteCard from "./components/QuoteCard";
import RendimientosCard from "./components/RendimientosCard";
import RiesgoPaisCard from "./components/RiesgoPaisCard";
import FijadoSlot from "./components/FijadoSlot";
import Seccion from "./components/Seccion";
import Toaster from "./components/Toaster";
import { HOME, SITIO, paginaPorRuta } from "./config/paginas";
import { CRIPTO, CURRENCY_SECTIONS, GRANOS, MERCADOS, type CurrencyCardConfig, type MarketCardConfig } from "./config/cards";
import { useBinanceQuotes, useHistoricoBinance, type ActivoBinance } from "./hooks/useBinance";
import { useCotizaciones } from "./hooks/useCotizaciones";
import { useDismiss } from "./hooks/useDismiss";
import { useEconomia } from "./hooks/useEconomia";
import { useFeriado } from "./hooks/useFeriado";
import { useFavoritos } from "./hooks/useFavoritos";
import { useHistoricoMercados } from "./hooks/useHistorico";
import { useEsMovil } from "./hooks/useEsMovil";
import { useMarketData } from "./hooks/useMarketData";
import { useMetales } from "./hooks/useMetales";
import { useRendimientos } from "./hooks/useRendimientos";
import { hayAlgunDatoDesactualizado } from "./lib/estadoDatos";
import { dolares, entero, formatearHora, pesos, porcentaje } from "./lib/format";
import { esClicDeNavegacionNormal } from "./lib/navegacion";
import { prepararResumen } from "./lib/resumenImagen";

// Un solo lugar para ir de "clave de favorito" (casa, key de mercado/grano, o
// el literal "riesgoPais") a su configuración estática, sin repetir el
// .find/.get en cada lugar que necesita renderizar una tarjeta por su clave.
const MONEDA_POR_KEY = new Map<string, CurrencyCardConfig>(
  CURRENCY_SECTIONS.flatMap((seccion) => seccion.cards).map((c) => [c.key, c])
);
// El rojo de la tarjeta de Riesgo País; lo usan la tarjeta y el encabezado de su página.
const RIESGO_PAIS_ACENTO = "#f87171";
const METALES = [
  { key: "oro", label: "Oro", accent: "#eab308" },
  { key: "plata", label: "Plata", accent: "#cbd5e1" },
] as const;
const MERCADO_POR_KEY = new Map<string, MarketCardConfig>([...MERCADOS, ...GRANOS, ...CRIPTO].map((m) => [m.key, m]));
// Activos cuyo precio e histórico salen de Binance (cripto y oro).
const ACTIVOS_BINANCE: ActivoBinance[] = [...MERCADOS, ...GRANOS, ...CRIPTO]
  .filter((m) => m.binance)
  .map((m) => ({ key: m.key, symbol: m.binance! }));

export default function App() {
  const { state } = useCotizaciones();
  const { riesgoPais, markets } = useMarketData();
  const { inflacion, uva } = useEconomia();
  const rendimientos = useRendimientos();
  const metales = useMetales();
  const feriado = useFeriado();
  const historicoMercados = useHistoricoMercados();
  const binance = useBinanceQuotes(ACTIVOS_BINANCE);
  const historicoBinance = useHistoricoBinance(ACTIVOS_BINANCE);
  // /dolar-blue, /dolar-mep…: la misma app con un título y un texto propios.
  // Los enlaces que se quedan dentro de la app (header, pie, la propia
  // página) navegan con el historial en vez de recargar el documento: entrar
  // y salir de estas páginas es instantáneo, y atrás/adelante del navegador
  // funcionan como se espera. Un enlace externo o la URL tipeada de cero
  // siguen sirviendo el HTML ya armado para cada página (ver vite.config.ts).
  const [ruta, setRuta] = useState(() => window.location.pathname);
  useEffect(() => {
    const alCambiarHistorial = () => setRuta(window.location.pathname);
    window.addEventListener("popstate", alCambiarHistorial);
    return () => window.removeEventListener("popstate", alCambiarHistorial);
  }, []);
  const pagina = useMemo(() => paginaPorRuta(ruta), [ruta]);

  const irA = useCallback((nuevaRuta: string) => {
    if (nuevaRuta !== window.location.pathname) {
      window.history.pushState(null, "", nuevaRuta);
      setRuta(nuevaRuta);
    }
    window.scrollTo({ top: 0 });
  }, []);

  const manejarNavegacion = useCallback(
    (nuevaRuta: string) => (e: MouseEvent<HTMLAnchorElement>) => {
      if (!esClicDeNavegacionNormal(e)) return;
      e.preventDefault();
      irA(nuevaRuta);
    },
    [irA]
  );
  const { favoritos, esFavorito, toggleFavorito, mover } = useFavoritos();
  // En celular se reordena arrastrando; en web quedan las flechas.
  const esMovil = useEsMovil();

  // El conversor vive plegado en la sección Dólar y se abre a pedido; al
  // cerrarlo se desmonta y el monto se borra.
  const [mostrarConversor, setMostrarConversor] = useState(false);
  const alternarConversor = () => setMostrarConversor((v) => !v);
  const [mostrarInfoApp, setMostrarInfoApp] = useState(false);

  // El "Acerca de" del header se cierra tocando afuera del header o con Escape.
  const headerRef = useRef<HTMLElement | null>(null);
  const cerrarInfoApp = useCallback(() => setMostrarInfoApp(false), []);
  useDismiss(mostrarInfoApp, headerRef, cerrarInfoApp);

  // El HTML de cada página ya trae su título (ver vite.config.ts), pero un
  // service worker puede servir el de otra, y ahora que se navega sin
  // recargar (ver `irA`) nada más actualiza estos tags al ir de una página a
  // otra o de vuelta a la home: acá se corrigen siempre del lado del cliente.
  useEffect(() => {
    document.title = pagina ? pagina.titulo : HOME.titulo;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", pagina ? pagina.descripcion : HOME.descripcion);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute("href", pagina ? `${SITIO}/${pagina.slug}` : `${SITIO}/`);
  }, [pagina]);

  // Base de la brecha cambiaria (blue/MEP/CCL contra el oficial). Si el
  // oficial todavía no llegó o vale 0, ninguna tarjeta muestra el badge.
  const ventaOficial = state.oficial?.data?.venta ?? null;

  // Hora de nuestro último refresco correcto. No es la fecha que informa la
  // fuente: DolarAPI la redondea y puede quedarse igual aunque la app sí
  // consulte cada 5 minutos.
  const ultimaActualizacion = useMemo(() => {
    const momentos = [...Object.values(state).map((e) => e.savedAt), riesgoPais.savedAt].filter(
      (t): t is number => t !== null
    );
    return momentos.length ? formatearHora(new Date(Math.max(...momentos))) : null;
  }, [state, riesgoPais.savedAt]);

  // "cotizaciones en vivo" es una afirmación de frescura: si alguna de las
  // cotizaciones principales quedó en "stale" o "error" (la fuente falló y se
  // está mostrando la última copia guardada), no corresponde seguir
  // afirmándolo. Nunca se presenta un dato viejo como si fuera actual.
  const hayDatosDesactualizados = useMemo(
    () => hayAlgunDatoDesactualizado([...Object.values(state).map((e) => e.status), riesgoPais.status]),
    [state, riesgoPais.status]
  );

  // Un refresco periódico vuelve a poner "loading" en todas las fuentes antes
  // de pedir los datos de nuevo. Lo usamos para mostrar un pulso breve junto a
  // la hora: confirma que la app realmente está sincronizando en ese momento,
  // no un adorno fijo.
  const sincronizando = useMemo(
    () =>
      [...Object.values(state), riesgoPais, ...Object.values(markets), ...Object.values(binance.quotes)].some(
        (entry) => entry?.status === "loading"
      ),
    [state, riesgoPais, markets, binance.quotes]
  );

  // dibujarResumen recién lee esto al tocar "Resumen", pero recalcularlo acá
  // en cada refresco de cotizaciones (y no en cada tecla del conversor, que no
  // lo toca) es barato y evita rearmarlo desde cero en el click.
  const resumenDatos = useMemo(
    () => prepararResumen(state, riesgoPais.data),
    [state, riesgoPais.data]
  );


  function renderMercado({ key, label, ticker, detalle, accent, icon, info, variacionTitle }: MarketCardConfig) {
    // Cripto y oro vienen de Binance (otra fuente, otra cadencia).
    const esBinance = ACTIVOS_BINANCE.some((a) => a.key === key);
    const entry = esBinance ? binance.quotes[key] : markets[key];
    const historico = esBinance ? (historicoBinance[key] ?? null) : (historicoMercados?.[key] ?? null);

    return (
      <MarketCard
        key={key}
        label={label}
        icon={icon}
        ticker={ticker}
        detalle={detalle}
        accent={accent}
        info={info}
        variacionTitle={variacionTitle}
        data={entry?.data ?? null}
        status={entry?.status ?? "loading"}
        savedAt={entry?.savedAt ?? null}
        historico={historico}
        favorito={esFavorito(key)}
        onToggleFavorito={() => toggleFavorito(key)}
      />
    );
  }

  // Las cotizaciones que puede usar el conversor: las mismas de las tarjetas.
  const opcionesConversor: OpcionConversor[] = CURRENCY_SECTIONS.flatMap((section) => section.cards).map(
    ({ key, label, nombre, icon, accent }) => ({
      key,
      label,
      nombre,
      icon,
      accent,
      moneda: key.startsWith("eur") ? "EUR" : key.startsWith("brl") ? "BRL" : "USD",
      data: state[key]?.data ?? null,
      status: state[key]?.status ?? "loading",
      savedAt: state[key]?.savedAt ?? null,
    })
  );

  function renderMoneda({ key, label, nombre, accent, icon, conBrecha, descripcion }: CurrencyCardConfig) {
    const ventaCasa = state[key]?.data?.venta ?? null;
    const brecha =
      conBrecha && ventaOficial && ventaCasa ? ((ventaCasa - ventaOficial) / ventaOficial) * 100 : null;

    return (
      <QuoteCard
        key={key}
        casa={key}
        label={label}
        nombre={nombre}
        descripcion={descripcion}
        icon={icon}
        accent={accent}
        data={state[key]?.data ?? null}
        status={state[key]?.status ?? "loading"}
        savedAt={state[key]?.savedAt ?? null}
        brecha={brecha}
        favorito={esFavorito(key)}
        onToggleFavorito={() => toggleFavorito(key)}
      />
    );
  }

  function renderRiesgoPais() {
    return (
      <RiesgoPaisCard
        key="riesgoPais"
        icon={<IconPulse />}
        accent={RIESGO_PAIS_ACENTO}
        data={riesgoPais.data}
        status={riesgoPais.status}
        savedAt={riesgoPais.savedAt}
        favorito={esFavorito("riesgoPais")}
        onToggleFavorito={() => toggleFavorito("riesgoPais")}
      />
    );
  }

  function renderInflacion() {
    return (
      <InflacionCard
        key="inflacion"
        icon={<IconGlyph glyph="%" />}
        accent="#fbbf24"
        data={inflacion.data}
        status={inflacion.status}
        savedAt={inflacion.savedAt}
        favorito={esFavorito("inflacion")}
        onToggleFavorito={() => toggleFavorito("inflacion")}
      />
    );
  }

  function renderUva() {
    return (
      <UvaCard
        key="uva"
        icon={<IconTrend />}
        accent="#a3e635"
        data={uva.data}
        status={uva.status}
        savedAt={uva.savedAt}
        favorito={esFavorito("uva")}
        onToggleFavorito={() => toggleFavorito("uva")}
      />
    );
  }

  function renderRendimientos() {
    return (
      <RendimientosCard
        key="rendimientos"
        icon={<IconBank />}
        accent="#22d3ee"
        plazoFijo={rendimientos.plazoFijo}
        billeteras={rendimientos.billeteras}
        favorito={esFavorito("rendimientos")}
        onToggleFavorito={() => toggleFavorito("rendimientos")}
      />
    );
  }

  function renderMetal({ key, label, accent }: (typeof METALES)[number]) {
    return (
      <MetalCard
        key={key}
        label={label}
        icon={<IconIngot />}
        accent={accent}
        data={metales[key].data}
        status={metales[key].status}
        savedAt={metales[key].savedAt}
        mep={state.bolsa}
        favorito={esFavorito(key)}
        onToggleFavorito={() => toggleFavorito(key)}
      />
    );
  }

  // Dispatcher para la sección de Favoritos: cualquier tarjeta de la app se
  // puede favoritear, así que hace falta poder renderizar "la tarjeta que sea"
  // a partir de su sola clave, reusando exactamente el mismo render que usa
  // su sección de origen (misma data, mismo comportamiento).
  function renderPorClave(key: string) {
    if (key === "riesgoPais") return renderRiesgoPais();
    if (key === "inflacion") return renderInflacion();
    if (key === "uva") return renderUva();
    if (key === "rendimientos") return renderRendimientos();
    const metal = METALES.find((m) => m.key === key);
    if (metal) return renderMetal(metal);
    const moneda = MONEDA_POR_KEY.get(key);
    if (moneda) return renderMoneda(moneda);
    const mercado = MERCADO_POR_KEY.get(key);
    if (mercado) return renderMercado(mercado);
    return null; // favorito guardado de una clave que ya no existe
  }

  // Las cifras del momento de la tarjeta que ilustra la página, ya formateadas.
  function valoresEnVivo(clave: string): ValorDePagina[] {
    if (clave === "riesgoPais") {
      return riesgoPais.data
        ? [{ etiqueta: "Valor", texto: `${entero.format(riesgoPais.data.valor)} pb`, destacado: true }]
        : [];
    }
    if (clave === "btc") {
      const data = binance.quotes.btc?.data ?? null;
      if (!data) return [];
      const variacion = data.changePercent;
      return [
        { etiqueta: "Precio", texto: dolares.format(data.price), destacado: true },
        ...(variacion !== null
          ? [{ etiqueta: "Últimas 24 h", texto: `${variacion > 0 ? "+" : ""}${porcentaje(variacion)}` }]
          : []),
      ];
    }
    const cotizacion = state[clave]?.data;
    return cotizacion
      ? [
          { etiqueta: "Compra", texto: pesos.format(cotizacion.compra) },
          { etiqueta: "Venta", texto: pesos.format(cotizacion.venta), destacado: true },
        ]
      : [];
  }

  function acentoDe(clave: string): string {
    if (clave === "riesgoPais") return RIESGO_PAIS_ACENTO;
    return MONEDA_POR_KEY.get(clave)?.accent ?? MERCADO_POR_KEY.get(clave)?.accent ?? "#78beff";
  }

  function nombreDeClave(key: string): string {
    if (key === "riesgoPais") return "Riesgo País";
    if (key === "inflacion") return "Inflación mensual";
    if (key === "uva") return "UVA";
    if (key === "rendimientos") return "Rendimientos en pesos";
    const metal = METALES.find((m) => m.key === key);
    if (metal) return metal.label;
    return MONEDA_POR_KEY.get(key)?.nombre ?? MERCADO_POR_KEY.get(key)?.label ?? key;
  }

  return (
    <>
      <NetworkBanner />
      <Toaster />
      <div className="app">
        <header className="header" ref={headerRef}>
          <div className="headerTop">
            <div className="brand">
              <BrandMark size={42} className="brandMark" />
              <div className="brandText">
                {pagina ? (
                  <p className="title">
                    <a className="title__link" href="/" onClick={manejarNavegacion("/")}>
                      DollarTracker
                    </a>
                  </p>
                ) : (
                  <h1 className="title">
                    DollarTracker<span className="visuallyHidden">: {HOME.h1.toLowerCase().replace("argentina", "Argentina")}</span>
                  </h1>
                )}
                {ultimaActualizacion && (
                  <p className={`actualizado ${hayDatosDesactualizados ? "actualizado--alerta" : ""}`}>
                    {!hayDatosDesactualizados && sincronizando && (
                      <span className="actualizado__sync" aria-hidden="true" />
                    )}
                    {hayDatosDesactualizados
                      ? "Algunas cotizaciones no se pudieron actualizar"
                      : `Hoy ${ultimaActualizacion} · cotizaciones en vivo`}
                  </p>
                )}
              </div>
            </div>

            <div className="headerActions">
              <CardInfoButton
                activo={mostrarInfoApp}
                onToggle={() => setMostrarInfoApp((v) => !v)}
                label="Acerca de DollarTracker"
              />

            </div>
          </div>

          {mostrarInfoApp && (
            <CardInfoPanel>
              <p>
                Dólar, otras monedas, metales e indicadores de Argentina en una sola pantalla, sin crear una cuenta.
                Abrí una tarjeta para ver su histórico, y tocá su botón (i) para saber qué mide.
              </p>
              <p>Valores de referencia; no constituyen asesoramiento financiero ni recomendación de inversión.</p>
              <dl className="infoFicha">
                <div>
                  <dt>Cotizaciones</dt>
                  <dd>DolarAPI</dd>
                </div>
                <div>
                  <dt>Indicadores e históricos</dt>
                  <dd>ArgentinaDatos</dd>
                </div>
                <div>
                  <dt>Oro y plata</dt>
                  <dd>BCRA</dd>
                </div>
                <div>
                  <dt>Tus fijados</dt>
                  <dd>Solo en este dispositivo</dd>
                </div>
              </dl>
              <a className="infoPanel__link" href="/privacidad.html">
                Privacidad
              </a>
            </CardInfoPanel>
          )}
        </header>

        <main>
        <AvisoFeriado nombre={feriado} />

        {pagina && (
          <PaginaIntro
            pagina={pagina}
            accent={acentoDe(pagina.clave)}
            valores={valoresEnVivo(pagina.clave)}
            onNavegar={irA}
          />
        )}

        {favoritos.length > 0 && (
          <Seccion title="Fijados">
              {favoritos.map((key, i) => {
                const tarjeta = renderPorClave(key);
                if (!tarjeta) return null; // clave de una versión vieja de la app

                return (
                  <FijadoSlot key={key} arrastrable={esMovil} onMover={(d) => mover(key, d)}>
                    {!esMovil && (
                      <div className="favSlot__controls" role="group" aria-label={`Reordenar ${nombreDeClave(key)}`}>
                        <button
                          type="button"
                          className="favMoveBtn"
                          onClick={() => mover(key, -1)}
                          disabled={i === 0}
                          aria-label={`Mover ${nombreDeClave(key)} antes`}
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          className="favMoveBtn"
                          onClick={() => mover(key, 1)}
                          disabled={i === favoritos.length - 1}
                          aria-label={`Mover ${nombreDeClave(key)} después`}
                        >
                          ▶
                        </button>
                      </div>
                    )}
                    {tarjeta}
                  </FijadoSlot>
                );
              })}
          </Seccion>
        )}

        {CURRENCY_SECTIONS.map((section) => (
          <Seccion
            key={section.title}
            title={section.title}
            columnas={section.title === "Dólar" ? 3 : 2}
            action={
              section.title === "Dólar" ? (
                <>
                  <button
                    type="button"
                    className="shareChip shareChip--neutral"
                    onClick={alternarConversor}
                    aria-expanded={mostrarConversor}
                    title="Convertir un monto entre pesos y otras monedas"
                  >
                    <IconSwap width={16} height={16} />
                    Convertir
                  </button>
                  <CompartirResumenButton datos={resumenDatos} disabled={resumenDatos.dolares.length === 0} />
                </>
              ) : undefined
            }
            intro={
              section.title === "Dólar" ? (
                <>
                  {mostrarConversor && (
                    <Conversor opciones={opcionesConversor} />
                  )}
                </>
              ) : undefined
            }
          >
            {section.cards.map(renderMoneda)}
          </Seccion>
        ))}

        <Seccion title="Metales" columnas={2}>
          {METALES.map(renderMetal)}
        </Seccion>

        {MERCADOS.length > 0 && <Seccion title="Mercados">{MERCADOS.map(renderMercado)}</Seccion>}

        <Seccion title="Economía" columnas={4}>
          {renderRiesgoPais()}
          {renderInflacion()}
          {renderUva()}
          {renderRendimientos()}
        </Seccion>

        {GRANOS.length > 0 && <Seccion title="Granos" columnas={2}>{GRANOS.map(renderMercado)}</Seccion>}

        {CRIPTO.length > 0 && <Seccion title="Cripto">{CRIPTO.map(renderMercado)}</Seccion>}

        <Instalar />
        </main>

        <Pie slugActual={pagina?.slug ?? null} onNavegar={manejarNavegacion} />
      </div>
    </>
  );
}
