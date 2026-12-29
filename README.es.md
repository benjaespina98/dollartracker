# DollarTracker

[Read in English](README.md)

Una PWA que muestra las cotizaciones del dólar, el euro y el real en
Argentina, el riesgo país y una selección de mercados internacionales en una
sola pantalla, con histórico y sin registrarse.

![Licencia: MIT](https://img.shields.io/badge/license-MIT-blue)
![Desplegado en Vercel](https://img.shields.io/badge/deploy-vercel-black?logo=vercel)
![React 19](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)

App en producción: <https://dollartracker.com.ar>

![Dashboard con cotizaciones de dólar, euro y real](docs/screenshots/dashboard.jpg)
![Gráfico histórico de una cotización](docs/screenshots/historico.jpg)

## Funcionalidades

- Cotizaciones del dólar: oficial, blue, MEP, CCL, cripto y tarjeta.
- Cotizaciones del euro y el real brasileño.
- Dólar mayorista, riesgo país, inflación mensual y UVA.
- Rendimientos en pesos de plazos fijos y billeteras, con calculadora.
- Oro y plata por onza, en dólares y en pesos al MEP.
- Aviso en los feriados, cuando las cotizaciones no se mueven.
- Petróleo, índices bursátiles y granos (vía ETFs) están programados pero
  apagados: el plan gratuito de Twelve Data no permite mostrarlos en público.
  Ver `src/config/fuentes.ts`.
- Las criptomonedas (BTC, ETH, SOL, XRP) y el token de oro PAXG están programados pero apagados
  hasta confirmar el permiso de Binance (`src/config/fuentes.ts`).
- Histórico por tarjeta (7d / 30d / 90d / 1 año), con compartir y copiar.
- Cotizador que convierte un monto contra todas las cotizaciones a la vez.
- Página SEO propia por cotización (`/dolar-blue`, `/dolar-mep`, etc.),
  generada en el build, más soporte offline como PWA instalable.

## Stack

- Frontend: React 19, TypeScript 5.9, Vite 7.
- Backend: Vercel Edge Functions (TypeScript), usadas solo como proxy de
  Twelve Data.
- Datos: APIs públicas de DolarAPI, ArgentinaDatos, BCRA, Binance (Twelve Data está apagado).
  Sin base de datos propia.
- Testing: Vitest 4.
- Deploy: Vercel.

## Cómo correrlo localmente

```bash
npm install
npm run dev
```

| Variable | Requerida | Para qué sirve |
| --- | --- | --- |
| `TWELVE_DATA_API_KEY` | Solo para las tarjetas de Mercados | Ver `.env.example` |
| `VITE_DISABLE_ANALYTICS` | No | Apaga la analítica en el build |

## Tests

```bash
npm test
```

Corre la suite de Vitest: tests unitarios y de componentes que cubren la
obtención de datos y sus reintentos, el caché offline, la conversión de
monedas, el formato y los componentes principales de la interfaz.

## Estructura del proyecto

```
dollartracker/
├── api/        Edge Functions de Vercel (proxy de Twelve Data)
├── docs/       Documentación extendida
├── public/     Assets estáticos e íconos de la PWA
├── scripts/    Scripts de build (generador de imagen OG)
├── src/        App de React: components, hooks, lib, config
└── vercel.json Config de deploy, headers de seguridad y CSP
```

## Más documentación

- [Arquitectura](docs/architecture.md): fuentes de datos, caché, páginas por
  cotización, testing.
- [Despliegue](docs/deployment.md): variables de entorno, headers de
  seguridad, imagen OG, SEO.

## Autor

200 OK · [Instagram](https://www.instagram.com/200ok.dev/)

## Licencia

MIT, ver [LICENSE](LICENSE).
