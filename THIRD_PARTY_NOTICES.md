# Third-Party Notices

This file records direct dependencies and non-code media used by ORBITAL BLOOM. Exact resolved versions are locked in `package-lock.json`. License files installed by npm remain the authoritative package-specific text.

ORBITAL BLOOM does not imply endorsement by any dependency author or NASA.

## Production software

| Package | Resolved version at inventory | License | Project |
| --- | ---: | --- | --- |
| `@react-three/drei` | 10.7.7 | MIT | https://github.com/pmndrs/drei |
| `@react-three/fiber` | 9.6.1 | MIT | https://github.com/pmndrs/react-three-fiber |
| `@fontsource/ibm-plex-mono` | 5.3.0 | SIL OFL 1.1 | https://fontsource.org/fonts/ibm-plex-mono |
| `@fontsource/sora` | 5.3.0 | SIL OFL 1.1 | https://fontsource.org/fonts/sora |
| `astronomy-engine` | 2.1.19 | MIT | https://github.com/cosinekitty/astronomy |
| `lucide-react` | 1.27.0 | ISC; some icons derived from Feather under MIT | https://lucide.dev |
| `motion` | 12.42.2 | MIT | https://motion.dev |
| `react` | 19.2.8 | MIT | https://react.dev |
| `react-dom` | 19.2.8 | MIT | https://react.dev |
| `satellite.js` | 6.0.1 | MIT | https://github.com/shashwatak/satellite-js |
| `three` | 0.185.1 | MIT | https://threejs.org |
| `zustand` | 5.0.14 | MIT | https://github.com/pmndrs/zustand |

Selected copyright notices:

- React: Copyright Meta Platforms, Inc. and affiliates.
- Three.js: Copyright © 2010–2026 three.js authors.
- Satellite.js: Copyright © 2013 Shashwat Kandadai, UCSC Jack Baskin School of Engineering.
- Drei: Copyright © 2020 react-spring contributors.
- Zustand: Copyright © 2019 Paul Henschel.
- Motion: Copyright © 2024 Motion B.V.
- Lucide: Copyright © 2026 Lucide Icons and Contributors; Feather-derived icons copyright © 2013–present Cole Bemis.

## Fonts

The product bundles Sora 5.3.0 and IBM Plex Mono 5.3.0 locally through Fontsource packages. These font families are distributed under the SIL Open Font License 1.1. They are emitted as content-hashed WOFF/WOFF2 files by Vite and are not fetched from Google Fonts or another runtime CDN.

- Sora: Copyright 2019 The Sora Project Authors (https://github.com/sora-xor/sora-font).
- IBM Plex Mono: Copyright 2017 IBM Corp. All rights reserved; face-specific notices are retained in `node_modules/@fontsource/ibm-plex-mono/LICENSE`.

The font/package license files under `node_modules/@fontsource/` are authoritative. The OFL text is reproduced in `LICENSES.md`.

## Development and test software

These packages are not intended as standalone runtime services, but their tools/code may participate in the build:

| Package | Resolved version at inventory | License |
| --- | ---: | --- |
| `@playwright/test` | 1.62.0 | Apache-2.0 |
| `@testing-library/jest-dom` | 7.0.0 | MIT |
| `@testing-library/react` | 16.3.2 | MIT |
| `@vitejs/plugin-react` | 6.0.4 | MIT |
| `jsdom` | 29.1.1 | MIT |
| `typescript` | 7.0.2 | Apache-2.0 |
| `vite` | 8.1.5 | MIT |
| `vitest` | 4.1.10 | MIT |

Type declaration packages and transitive packages are enumerated with their license metadata in `package-lock.json`. Run `npm install` to restore their package-level `LICENSE`, `LICENSE.md`, `LICENSE.txt`, `COPYING`, and `NOTICE` files.

## NASA Earth textures

Runtime-local Earth textures are derived from NASA media:

- Blue Marble cloud-free day image by Reto Stöckli; enhancements by Robert Simmon; NASA Goddard Space Flight Center.
- Blue Marble cloud composite by Reto Stöckli; enhancements by Robert Simmon; NASA Goddard Space Flight Center.
- Black Marble: NASA Earth Observatory images by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román, NASA Goddard Space Flight Center.

Source URLs and local transformations are in `DATA_SOURCES.md` and `ASSET_INVENTORY.md`.

NASA’s [Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) state that NASA media and texture-map content are generally not subject to U.S. copyright and may be used for educational/informational graphical simulations and web pages, subject to the guidelines, source acknowledgement, third-party-rights checks, and no implied endorsement.

NASA insignia, logotype, seal, and identifiers have separate protections. None is included. ORBITAL BLOOM is independent and is not endorsed by NASA.

## Project concept imagery

The following original art-direction files were created specifically for this project:

- `docs/concepts/orbital-bloom-desktop.png`
- `docs/concepts/orbital-bloom-mobile.png`
- `docs/concepts/orbital-bloom-intro.png`
- derivative `public/assets/orbital-intro.jpg`

They are fictional design studies, not scientific imagery or NASA products. They remain subject to the repository owner’s project terms and carry no claim of scientific accuracy.

## Standard license texts

Applicable MIT, ISC, SIL OFL 1.1, and Apache 2.0 terms are identified in `LICENSES.md`. Package-specific notices take precedence if they differ.
