# CIE Field Assistant

Offline-capable PWA of Control, Instrumentation & Electrical engineering tools for power plant field teams.

## Features
- **Tools** – linear interpolation (solve for X or Y) and unit converter (pressure, temperature, flow, power, electrical, length, energy)
- **Notes** – Markdown + KaTeX maths notes with image attachments
- **Schedule** – simple task list with priority/category
- **Formulas** – searchable LaTeX formula reference with custom formulas
- **Calibration** – as-found/as-left records for pressure/level transmitters, gauges and switches, with PDF/CSV export

All data is stored in the browser's `localStorage` on the device; nothing is sent to a server.

## Development
```bash
npm ci
npm run dev      # dev server
npm run lint
npm run build    # production build to dist/
```
Pushes to `main` deploy to GitHub Pages via `.github/workflows/deploy.yml`.
