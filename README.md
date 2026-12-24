# HDD Bore Profile — Directional Drilling Diorama

Interactive 3D geological cutaway illustrating conceptual Horizontal Directional Drilling (HDD) bore geometry, minimum bend radius, overburden drilling-fluid containment (frac-out risk), and subsurface utility crossings beneath an active 2-lane highway.

> **Disclaimer:** Conceptual educational visualization only. Not intended for bore design, geotechnical frac-out modeling, construction execution, or PE sign-off. Always follow project plans, site geotechnical reports, utility owner clearances, and a licensed Professional Engineer (PE).

## Features

- **Arid Pine-Barren Daylight Diorama:** Crisp high-noon lighting, layered sand/clay/bedrock cross-section (`Clear Face` toggle), active 2-lane highway with animated vehicles, guardrails, scrub pines, entry HDD rig with tilting rack, bentonite mud tank, and exit HDPE pipe string on rollers.
- **Real-Time Bore Path & Telemetry:** Parametric cubic Bezier bore profile calculating effective cover depth, discrete minimum bend radius, conceptual max containment pressure (by soil type), and clearance gap to crossing gas and water mains.
- **Visual Failure Modes:** Bentonite **frac-out** plume rising through strata onto the active highway asphalt, tight bend-radius warning ring, and utility-clash highlighting.
- **US Customary / SI Metric Units:** Live toggle (`ft` / `m` and `psi` / `kPa`).
- **Performance & Mobile-First UX:** Cached shadow map (`shadowMap.autoUpdate = false`), capped Retina DPR (`1.5`), zero live-HUD backdrop blurs, loading screen, click-to-minimize FPS pill, single-row mobile telemetry bar, and compact bottom-sheet drawer.
- **Showcase Video Export:** Built-in `MediaRecorder` compositor (`R` shortcut or discreet footer `Rec` trigger) supporting **1:1** / **16:9** at **1080p / 2K / 4K**.

## Local Development

```bash
npm install
npm run dev
```

Build for static deployment (`base: './'`):

```bash
npm run build
npm run preview
```

## Tech Stack

- Vanilla JavaScript (ES Modules)
- [Three.js](https://threejs.org/) (`WebGLRenderer`, `OrthographicCamera`, `OrbitControls`, `PCFSoftShadowMap`, `ACESFilmicToneMapping`)
- [Vite](https://vite.dev/) (`base: './'`)
