/**
 * El plan gratuito de Twelve Data es solo para uso interno: no permite mostrar
 * sus datos en un sitio público (https://twelvedata.com/terms). En false se
 * ocultan sus tarjetas (petróleo, índices, soja y maíz) y api/market y
 * api/history dejan de entregar datos. Poner en true solo con un plan que
 * habilite mostrarlos.
 */
export const TWELVE_DATA_ACTIVO: boolean = false;

/**
 * No se pudo confirmar que Binance permita mostrar sus precios en un sitio
 * público (sus "API Market Data Terms" no están publicados donde se pudieran
 * leer). En false se ocultan el token de oro PAXG y las criptomonedas y la página /bitcoin-hoy, y
 * no se le pide nada a Binance. Poner en true con el permiso confirmado, y
 * volver a mencionarlo en los textos y en public/privacidad.html.
 */
export const BINANCE_ACTIVO: boolean = false;
