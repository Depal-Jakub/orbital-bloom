# ORBITAL BLOOM Asset Inventory

Inventory date: 2026-07-28. All runtime paths are same-origin and committed to the repository. The application must not hotlink these source URLs in production.

## Runtime assets

| Repository path | Role | Dimensions / format | Bytes | Load policy | Provenance / treatment |
| --- | --- | ---: | ---: | --- | --- |
| `public/assets/earth-day-2048.jpg` | Earth day albedo/color | 2048 × 1024 JPEG RGB | 266,599 | after Enter; critical scene tier | NASA Blue Marble cloud-free image; local copy |
| `public/assets/earth-night-2048.jpg` | night-side city-light mask | 2048 × 1024 JPEG grayscale | 133,814 | after Enter with other Earth textures | NASA Black Marble 2016 grayscale source, locally downsampled from 3600 × 1800 |
| `public/assets/earth-clouds-2048.jpg` | cloud alpha/luminance texture | 2048 × 1024 JPEG RGB | 829,367 | after Enter with other Earth textures; layer toggle controls rendering | NASA Blue Marble cloud composite; local copy |
| `public/assets/orbital-intro.jpg` | intro and no-WebGL static fallback | 1672 × 941 JPEG RGB | 255,832 | initial visual; responsive CSS crop | local optimized derivative of the intro concept |
| `public/orbital-mark.svg` | project favicon/brand mark | SVG, 32 viewBox | 423 | initial | original project artwork; no NASA insignia |

Runtime texture total is approximately 1.42 MiB uncompressed-on-disk transfer source before HTTP compression/cache behaviour. Decoded GPU memory is larger: each 2048 × 1024 RGB/RGBA upload can occupy roughly 6–8 MiB depending on upload format and mipmaps. The renderer must dispose unused quality tiers and report estimates honestly.

SHA-256:

| Path | SHA-256 |
| --- | --- |
| `public/assets/earth-day-2048.jpg` | `d4dc80a6ef571939d0abe04a9bed3d3d1e6cd63e59514be1c5e43a6b069e6f1e` |
| `public/assets/earth-night-2048.jpg` | `62d3c882d9f0acce57322b0b27d0a8f97329b9b23e0a04537f703cb1f761665f` |
| `public/assets/earth-clouds-2048.jpg` | `daddaad84d7a33bbbc86cdda3f591099f57cee8607b7bcf3b67eb7e4f7a1c793` |
| `public/assets/orbital-intro.jpg` | `aa4faadc3ceef98627b1c8af11c8457deec06c0acb164cb3a33caedef9f747b0` |
| `public/orbital-mark.svg` | `7ddc85c9d5caa79132ef2e651f2fb5e4bd577a5aaaeaae4b55cc900f881f4be1` |

Checksums document this reviewed snapshot; intentional recompression requires updating the inventory.

## Visual-direction concepts

These files are retained under `docs/concepts/` and are not loaded by the production application:

| Path | Intended viewport | Dimensions | Bytes | SHA-256 |
| --- | --- | ---: | ---: | --- |
| `docs/concepts/orbital-bloom-desktop.png` | desktop main instrument | 1672 × 941 | 1,678,181 | `4a13411a5b9cf91c6367eceaa63c3e99a25b81e4eacfd400ed65a71029eccc06` |
| `docs/concepts/orbital-bloom-mobile.png` | portrait mobile composition | 852 × 1846 | 1,650,199 | `f3b2ea9456d0e5a63eac030a12995b13d1c23931687f1087fc044addb41bf16a` |
| `docs/concepts/orbital-bloom-intro.png` | intro / first frame | 1672 × 941 | 1,778,649 | `156d6e65e0498a0ceda8688a0dbbfb8b08e4eb7c278774b7bd258b6c2add3feb` |

The concepts were created specifically as visual direction for ORBITAL BLOOM. They depict a fictional interface and synthetic orbital scene; they are not satellite data, NASA imagery, or evidence of implemented numerical accuracy. `public/assets/orbital-intro.jpg` is the optimized runtime derivative of the intro composition.

## Release-review media

These files are retained under `screenshots/`, are linked from the README, and are not loaded by the production application:

| Path | Format / dimensions | Bytes | SHA-256 |
| --- | ---: | ---: | --- |
| `screenshots/orbital-bloom-intro.png` | PNG, 1920 × 1080 | 1,852,857 | `d4320afb70a2837671ea85dfec8ab0defd6e1eee7fbd2956eeccb58f12c16f8d` |
| `screenshots/orbital-bloom-desktop.png` | PNG, 1920 × 1080 | 1,078,207 | `4f9c8a1cf311d531451832664676ab93a417457e51b55981508b760bcc576fbb` |
| `screenshots/orbital-bloom-mobile.png` | PNG, 390 × 844 | 212,064 | `10ab376737a2bf6fd1ed6c7a2bd0724c3339f26d90027519dd9cade1e6afdf7a` |
| `screenshots/orbital-bloom-interaction.webm` | VP8 WebM, 1280 × 720, 13.8 s | 3,410,189 | `30171faabdaf6bc495e9d025cc68fe383a369e9d59c5b5c2ee39bc9afd47a053` |

The interactive captures were recorded in headed Chromium with WebGL2 on an Apple M4 Metal renderer. They demonstrate the reviewed release state rather than scientific or orbital truth.

## Source records for Earth textures

### Day

- Local: `public/assets/earth-day-2048.jpg`
- Source: `https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57730/land_ocean_ice_2048.jpg`
- Source dimensions: 2048 × 1024
- Credit: NASA Goddard Space Flight Center. Blue Marble image by Reto Stöckli; enhancements by Robert Simmon.

### Night

- Local: `public/assets/earth-night-2048.jpg`
- Source: `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_01deg_gray.jpg`
- Source dimensions: 3600 × 1800
- Local treatment: downsampled to 2048 × 1024 and retained as grayscale JPEG.
- Credit: NASA Earth Observatory images by Joshua Stevens, using Suomi NPP VIIRS data from Miguel Román, NASA Goddard Space Flight Center.

### Clouds

- Local: `public/assets/earth-clouds-2048.jpg`
- Source: `https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57747/cloud_combined_2048.jpg`
- Source dimensions: 2048 × 1024
- Local treatment: used as cloud luminance/alpha information; never described as current weather.
- Credit: NASA Goddard Space Flight Center. Blue Marble imagery by Reto Stöckli; enhancements by Robert Simmon.

NASA’s official media guidance says NASA media and texture-map content are generally available for educational/informational simulations and web pages, subject to its guidelines, source acknowledgement, third-party-rights checks, and no implied endorsement. NASA identifiers and logos are protected and are not used here. See [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) and `LICENSES.md`.

## Procedural and code-generated assets

The following are generated at runtime from fixed source constants/seeds and have no external asset file:

- starfield points;
- orbit and ground-track line buffers;
- spacecraft marker geometry;
- sensor footprint fill/outline;
- graticule;
- terminator/twilight visualization;
- synthetic cloud percentage used by opportunity filtering;
- synthetic thermal fields and sampled coverage geometry;
- sampled ground-track SVG and opportunity CSV;
- PNG/JSON/coverage downloads.

Generated output must include its seed/method metadata where relevant. Runtime exports belong to the visitor and are never uploaded.

## Fonts

Sora and IBM Plex Mono are installed as local npm assets and emitted into Vite’s content-hashed build output. They make no Google Fonts or other runtime CDN request.

| Package | Resolved version | Role | License |
| --- | ---: | --- | --- |
| `@fontsource/sora` | 5.3.0 | headings, mode names, interface chrome | SIL OFL 1.1 |
| `@fontsource/ibm-plex-mono` | 5.3.0 | UTC, coordinates, elements, telemetry | SIL OFL 1.1 |

`src/main.tsx` imports Sora 400/500/600 and IBM Plex Mono 400/500. Fontsource emits the matching local WOFF/WOFF2 language-subset files into `dist` (32 font files, 338,716 bytes in the reviewed build); none is fetched from a runtime CDN. The built filenames are hashed and receive immutable caching from `netlify.toml`. Font copyright and OFL terms are recorded in `THIRD_PARTY_NOTICES.md` and `LICENSES.md`.

## Excluded assets and services

The project intentionally includes no:

- Cesium ion token or asset;
- remote globe tiles;
- remote terrain;
- live satellite catalogue;
- weather API;
- Google Fonts request;
- CDN JavaScript;
- remote GLB/model;
- NASA logo, insignia, or seal;
- audio track;
- user-uploaded content.

## Asset acceptance checklist

- [ ] File is committed and served from the app origin.
- [ ] Dimensions, bytes, source, credit, and rights are recorded.
- [ ] No hidden metadata exposes private information.
- [ ] Texture orientation/color space is verified on the globe.
- [ ] Night/cloud masks affect only the intended lighting channel.
- [ ] Asset has a slow/failure fallback.
- [ ] Optional asset is not preloaded before conscious entry.
- [ ] CSP, worker, canvas export, and Netlify MIME behaviour remain valid.
- [ ] High/Low tier replacement disposes prior GPU resources.
