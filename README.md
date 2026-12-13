# BRICKLAB — LEGO DATA MOTION

An animated data-visualisation dashboard built from the supplied Rebrickable CSV files.

## Getting started

```powershell
npm.cmd install
npm.cmd run dev
```

Then open the local URL provided by Vite.

## Production

```powershell
npm.cmd run build
npm.cmd run preview
```

## Architecture

- React owns HTML and SVG rendering.
- D3 is used for scales, aggregations, and data calculations.
- `src/hooks/useDimensions.js` measures containers with `ResizeObserver`.
- `ChartFrame` passes dimensions to the charts.
- Axes are reusable React components.
- React Spring animates data changes.
- Each component has its own CSS file; `global.css` is imported once in `main.jsx`.

## Data

The app keeps only the data files used by the interface in `public/data/`: `sets.csv`, `themes.csv`, `colors.csv`, and the pre-aggregated `color_usage_by_period.json`. The other source CSV files were removed because the app does not load or reference them.

Source: Rebrickable data supplied with the project.

## Animated visualisations

- The LEGO journey is a line-chart timeline with autoplay, pause, a time slider, and an animated cursor.
- The LEGO colour palette displays the 12 most-used colours as compact brick-inspired tiles, optimised for smaller screens.
- Visualisations use the Rebrickable CSV files stored in `public/data/`.

Animations respect the system's reduced-motion preference.
