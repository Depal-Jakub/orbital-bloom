# ORBITAL BLOOM

An interactive Earth-observation theatre for exploring synthetic satellites, sensor coverage, sunlight, and orbital opportunity windows.

[![CI](https://github.com/Depal-Jakub/orbital-bloom/actions/workflows/ci.yml/badge.svg)](https://github.com/Depal-Jakub/orbital-bloom/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![WebGL2](https://img.shields.io/badge/renderer-WebGL2-101010)

![ORBITAL BLOOM desktop interface](./screenshots/orbital-bloom-desktop.png)

ORBITAL BLOOM turns orbital mechanics into a cinematic, hands-on instrument. A time-driven 3D Earth, 36 fictional spacecraft, sensor footprints, ground tracks, illumination states, AOI tools, and constellation comparisons all run locally in the browser.

The project is designed as an educational and portfolio experience. It is not a live fleet tracker, mission-planning tool, or acquisition platform.

## Highlights

- Explore 36 deterministic spacecraft across six synthetic constellations.
- Scrub simulation time or play it at `1x`, `60x`, `600x`, and `3600x`.
- Follow a selected spacecraft from orbit, nadir, or ground-track camera views.
- Draw point, circle, rectangle, and polygon areas of interest.
- Inspect sampled opportunity windows, illumination, sensor geometry, and coverage.
- Compare constellations in Coverage Bloom and examine light in Sunlight Lab.
- Export PNG, CSV, JSON, SVG, shareable URLs, and coverage snapshots.
- Use keyboard, touch, reduced-motion, low-quality, and static fallback modes.

[Watch the interaction reel](./screenshots/orbital-bloom-interaction.webm)

## Technology

| Layer | Approach |
| --- | --- |
| Interface | React 19, strict TypeScript, Zustand, Motion |
| 3D scene | Three.js, React Three Fiber, Drei, WebGL2 |
| Orbit calculations | `satellite.js`, deterministic Kepler fallback |
| Solar geometry | Astronomy Engine |
| Background work | Module worker for AOI windows and coverage |
| Tooling | Vite 8, Vitest, Playwright |

The interactive renderer is code-split behind the entry action. Fonts, textures, catalogue data, and project artwork are bundled locally, so the production app has no runtime API, account, analytics, paid key, CDN, or external tile-service dependency.

## Quick Start

Requirements:

- Node.js 22
- npm 10 or newer
- A WebGL2-capable browser for the full 3D scene

```bash
nvm use
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create the production bundle |
| `npm run preview` | Preview the production bundle locally |
| `npm run typecheck` | Run TypeScript project checks |
| `npm test` | Run the unit test suite once |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run generate:catalog` | Rebuild the deterministic satellite catalogue |

## Project Structure

```text
src/
  components/   interface, controls, timeline, and panels
  data/         frozen synthetic satellite catalogue
  lib/          orbit, AOI, coverage, export, and formatting logic
  scene/        Earth, spacecraft, atmosphere, and star rendering
  state/        shared interaction state
  workers/      asynchronous orbit and coverage calculations
tests/e2e/      browser-level interaction tests
public/assets/  local Earth textures and fallback artwork
```

## Simulation Scope

The catalogue is deliberately labelled **Frozen synthetic catalogue** in the interface. Spacecraft names, operators, capabilities, cloud values, opportunities, and coverage results are fictional or demonstrative.

Orbit and solar calculations are suitable for interaction and visual explanation, not operations. The scene uses frozen TLE samples where available, deterministic approximations elsewhere, sampled AOI intersections, and logarithmically compressed orbital altitude for legibility.

Do not use exported opportunity windows for spacecraft operations, acquisition ordering, navigation, safety, or scientific validation. The numerical assumptions and coordinate conventions are documented in [DATA_AND_COORDINATES.md](./DATA_AND_COORDINATES.md).

## Accessibility and Resilience

The interface is keyboard reachable, includes visible focus states and a data-table alternative, and does not rely on color alone. Reduced-motion preferences remove non-essential transitions. If WebGL2 is unavailable or the context is lost, the application keeps the catalogue, controls, methodology, and scene summary available over a static fallback.

## Documentation

- [Design specification](./DESIGN_SPEC.md)
- [Interaction contract](./INTERACTION_CONTRACT.md)
- [Data and coordinate model](./DATA_AND_COORDINATES.md)
- [Performance budget](./PERFORMANCE_BUDGET.md)
- [Asset inventory](./ASSET_INVENTORY.md)
- [Data sources](./DATA_SOURCES.md)
- [Third-party notices](./THIRD_PARTY_NOTICES.md)

## Media and Attribution

Earth textures are local derivatives of NASA Blue Marble and Black Marble media. Source URLs, transformations, credits, and checksums are recorded in [DATA_SOURCES.md](./DATA_SOURCES.md) and [ASSET_INVENTORY.md](./ASSET_INVENTORY.md).

ORBITAL BLOOM is an independent project and is not affiliated with or endorsed by NASA.

## License

The source code and original project artwork are all rights reserved. Third-party software, fonts, and NASA media remain subject to their respective terms; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) and [LICENSES.md](./LICENSES.md).
