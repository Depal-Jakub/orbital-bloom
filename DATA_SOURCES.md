# ORBITAL BLOOM Data Sources

## Source policy

ORBITAL BLOOM runs without external APIs. Runtime requests are limited to files emitted in the static build and served from the same origin. The source links below are provenance records; the deployed application does not fetch them.

No data in this project should be interpreted as live, authoritative, operational, or representative of a current fleet.

## Frozen synthetic spacecraft catalogue

- Repository source: `src/data/catalog.ts`
- Types: `src/lib/orbit/types.ts`
- Epoch: `2026-01-15T12:00:00.000Z`
- Objects: 36
- Constellations: 6
- Status: entirely synthetic and deterministic

Spacecraft IDs/names, operators, OMM-like elements, sensor types, swath widths, nominal demo resolution, off-nadir limits, statuses, and launch years were authored/generated specifically for this experience. Synthetic NORAD-like IDs `99001`–`99036` are intentionally outside the context of a claimed real catalogue. They must not be joined to live NORAD/CelesTrak/Space-Track data or presented as real objects.

The generator uses fixed arrays, arithmetic spacing, and stable catalogue order. `scripts/generate-catalog.mjs` is the reproducibility entry point when regeneration is needed. A generated update must retain the disclosure and update tests/snapshots/version metadata.

No CelesTrak, Space-Track, ESA, commercial provider, or live OMM/TLE feed is used.

## Orbit and coordinate algorithms

These are software/method sources rather than external runtime data:

- `satellite.js` locally propagates the frozen OMM-like records with SGP4.
- A deterministic two-body Kepler method is the named fallback.
- WGS84 constants and GMST/geodetic conversions are implemented in `src/lib/orbit/geo.ts`.
- Astronomy Engine may supply local Sun/Moon positions; a documented low-order solar approximation supplies a deterministic fallback.

Method details and limitations are in [DATA_AND_COORDINATES.md](./DATA_AND_COORDINATES.md). Library licenses are in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

## Earth day texture

- Local file: `public/assets/earth-day-2048.jpg`
- Frozen source URL: `https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57730/land_ocean_ice_2048.jpg`
- Publisher: NASA Goddard Space Flight Center / NASA Earth Observatory
- Description: Blue Marble cloud-free day composite
- Credit: Blue Marble image by Reto Stöckli; enhancements by Robert Simmon.
- Runtime status: local, frozen, not downloaded by build

## Earth night texture

- Local file: `public/assets/earth-night-2048.jpg`
- Frozen source URL: `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_01deg_gray.jpg`
- Publisher: NASA Earth Observatory / NASA Goddard Space Flight Center
- Description: Black Marble 2016 grayscale night-light composite
- Local transformation: downsampled from 3600 × 1800 to 2048 × 1024
- Credit: NASA Earth Observatory images by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román, NASA Goddard Space Flight Center.
- Runtime status: local, frozen, not a current city-light or population product

## Cloud texture

- Local file: `public/assets/earth-clouds-2048.jpg`
- Frozen source URL: `https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57747/cloud_combined_2048.jpg`
- Publisher: NASA Goddard Space Flight Center / NASA Earth Observatory
- Description: Blue Marble cloud composite used as a visual alpha/luminance layer
- Credit: Blue Marble imagery by Reto Stöckli; enhancements by Robert Simmon.
- Runtime status: local, frozen, illustrative; explicitly not weather

## Interface concepts

- `docs/concepts/orbital-bloom-desktop.png`
- `docs/concepts/orbital-bloom-mobile.png`
- `docs/concepts/orbital-bloom-intro.png`
- runtime derivative: `public/assets/orbital-intro.jpg`

These project-specific art-direction assets portray a fictional interface, fictional spacecraft, and non-scientific scene composition. They are not an Earth observation dataset or a source for numerical values.

## Synthetic environmental fields

### Cloud percentage

Opportunity cloud percentage is a deterministic hash of satellite ID and UTC hour bucket, returning an integer from 0 to 100. It is deliberately uncorrelated with the NASA cloud texture and must be labelled `Synthetic cloud`.

### Thermal layer

Any thermal surface is a fixed-seed demonstration texture/index. It is not temperature measurement, analysis, or forecast unless a future version adds a separately sourced and licensed frozen dataset.

### Coverage

Coverage is generated locally in a module worker from the synthetic catalogue over the selected `6 h`, `24 h`, `3 d`, or `7 d` timeline range. It uses the catalogue swaths, range-dependent propagation steps, and a 4° pseudo-hex surface grid. The on-globe A/B views consume accumulated sampled touches; Difference preserves the sign of `visitsA - visitsB` in its color encoding. This is not a guarantee of acquisitions or revisit performance.

### Stars

The starfield is seeded procedural geometry. It does not represent a named star catalogue and must not expose astronomy catalogue labels.

## NASA usage note

NASA’s [Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) state that NASA media, including texture-map content, is generally available for educational and informational uses such as graphical simulations and web pages, with source acknowledgement and no implied endorsement. Some NASA pages may contain third-party material; use requires checking the specific source. NASA insignia, logotype, identifiers, and seals have separate protections and are not included.

ORBITAL BLOOM is an independent project. NASA has not reviewed, approved, sponsored, or endorsed it.

## Reproducibility checklist

For any data/asset change:

1. save the source URL and retrieval date;
2. keep the downloaded source outside runtime or record exactly how the local file was derived;
3. record original/local dimensions, bytes, checksum, crop, color conversion, and compression;
4. retain required attribution/licence terms;
5. ensure the build succeeds with network disabled;
6. verify the deployed app makes no runtime request to the source;
7. update catalogue/data version and deterministic tests;
8. preserve a prominent synthetic/frozen disclaimer.
