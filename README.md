# DollarTracker

[Leer en español](README.es.md)

A PWA that shows Argentina's dollar, euro and real exchange rates, country
risk and a selection of international markets on one screen, with history
and no sign-up.

![License: MIT](https://img.shields.io/badge/license-MIT-blue)
![Deployed on Vercel](https://img.shields.io/badge/deploy-vercel-black?logo=vercel)
![React 19](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)

Live app: <https://dollartracker.com.ar>

![Dashboard showing dollar, euro and real quotes](docs/screenshots/dashboard.jpg)
![Historical chart for a quote](docs/screenshots/historico.jpg)

## Features

- Dollar rates: oficial, blue, MEP, CCL, cripto and tarjeta.
- Euro and Brazilian real quotes.
- Wholesale (mayorista) dollar, country risk, monthly inflation and UVA.
- Yields in pesos for fixed-term deposits and wallets, with a calculator.
- Gold and silver per troy ounce, in dollars and in pesos at the MEP rate.
- A notice on Argentine holidays, when quotes do not move.
- Oil, stock indices and grains (ETF proxies) are built in but switched off:
  Twelve Data's free plan does not allow public display. See
  `src/config/fuentes.ts`.
- Crypto prices (BTC, ETH, SOL, XRP) and the PAXG gold token are built in but switched off
  until Binance's permission is confirmed (`src/config/fuentes.ts`).
- Per-card history (7d / 30d / 90d / 1 year), with share and copy.
- Converter that checks one amount against every rate at once.
- SEO landing page per quote (`/dolar-blue`, `/dolar-mep`, etc.), generated
  at build time, plus offline support as an installable PWA.

## Stack

- Frontend: React 19, TypeScript 5.9, Vite 7.
- Backend: Vercel Edge Functions (TypeScript), used only as a Twelve Data
  proxy.
- Data: DolarAPI, ArgentinaDatos, BCRA, Binance public APIs (Twelve Data is switched off).
  No own database.
- Testing: Vitest 4.
- Deploy: Vercel.

## Running locally

```bash
npm install
npm run dev
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `TWELVE_DATA_API_KEY` | Only for the Markets cards | See `.env.example` |
| `VITE_DISABLE_ANALYTICS` | No | Disables analytics in the build |

## Tests

```bash
npm test
```

Runs the Vitest suite: unit and component tests covering data fetching and
retries, offline caching, currency conversion, formatting, and the main UI
components.

## Project structure

```
dollartracker/
├── api/        Vercel Edge Functions (Twelve Data proxy)
├── docs/       Extended documentation
├── public/     Static assets and PWA icons
├── scripts/    Build scripts (OG image generator)
├── src/        React app: components, hooks, lib, config
└── vercel.json Deploy config, security headers and CSP
```

## More documentation

- [Architecture](docs/architecture.md): data sources, caching, per-quote
  pages, testing.
- [Deployment](docs/deployment.md): environment variables, security headers,
  OG image, SEO.

## Author

200 OK · [Instagram](https://www.instagram.com/200ok.dev/)

## License

MIT, see [LICENSE](LICENSE).
