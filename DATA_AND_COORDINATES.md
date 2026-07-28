# ORBITAL BLOOM Data and Coordinate Contract

## Truth and intended use

The catalogue, operators, sensor performance, cloud fields, opportunities, and coverage are synthetic demonstrations. They are frozen so the same input produces the same theatre; they are not a representation of the current space environment.

The mandatory UI disclosure is:

> Frozen synthetic catalogue — demonstrative orbital elements, sensors and operators; not a current or real fleet.

Nothing in the project is suitable for navigation, conjunction assessment, tasking, acquisition ordering, spacecraft control, scientific retrieval, or safety decisions.

## Current UI integration boundary

The repository contains deterministic, tested numerical modules for catalogue validation, propagation, coordinate conversion, ground tracks, approximate AOI windows, coverage accumulation, URL state, footprint intersection, and worker messages. The theatre binds the primary visible analytical layers to them:

- satellite position, selected orbit, ground track, and ground-track SVG use the frozen catalogue and propagator;
- Earth/Sun/Moon scene directions and the Sunlight inspector use the shared UTC clock, with the approximation differences documented below;
- the visible footprint samples a generic sensor-cone boundary and intersects its rays with the WGS84 reference ellipsoid;
- point/circle/rectangle AOIs use representative single-hit geometry, while polygon AOIs accept multiple globe hits with Undo/Finish controls;
- inspector opportunity rows and timeline opportunity bands are generated asynchronously by `generateOpportunityWindows` through the orbit module worker, with explicit loading/error/empty states and no fabricated rows;
- timeline sunlight/eclipse bands are generated from propagated position and the approximate Earth-umbra classifier;
- on-globe Coverage Bloom uses worker-backed `generateGroundTrack` and `accumulateTrackCoverage`, followed by signed `compareCoverage`, for the selected range and constellation inputs.

These integrations remain synthetic and approximate. A propagated or ellipsoid-intersected display is still not operational: the catalogue, sensor geometry, screening model, cloud values, temporal sampling, and altitude compression are demonstrative.

## Catalogue identity

- Source module: `src/data/catalog.ts`
- Shared types: `src/lib/orbit/types.ts`
- Object count: exactly 36
- Constellation count: exactly 6
- Frozen epoch: `2026-01-15T12:00:00.000Z`
- Synthetic NORAD-like range: `99001`–`99036`
- Hero object: `iris-07` / `IRIS-07`
- Generation: deterministic, fixed ordering and fixed seeds/constants in source

The six constellation/orbit classes are:

| Constellation | Orbit class | Purpose in the theatre |
| --- | --- | --- |
| Aurora Lens | sun-synchronous | repeatable daylight-oriented optical comparison |
| Crown Polar | polar | full-latitude ground-track reading |
| Meridian Arc | mid-inclination | populated-latitude comparison |
| Equator Tide | equatorial | low-latitude/ocean reading |
| Apogee Lantern | highly elliptical | changing altitude and dwell illustration |
| Stillpoint Array | geostationary sample | high-altitude, slow-ground-motion comparison |

Names and operators are fictional. Launch year is demo metadata.

## Satellite schema

Each `SyntheticSatellite` contains:

| Field | Type/unit | Validation |
| --- | --- | --- |
| `id` | stable lowercase string | unique, used by URL/export |
| `name` | display string | non-empty; fictional |
| `operator` | display string | non-empty; fictional |
| `constellationId`, `constellationName` | string | resolves to one of six groups |
| `omm` | frozen OMM-like record | required fields parse and epoch is valid |
| `sensorType` | enum | optical, SAR, thermal, hyperspectral, weather, ocean, communications |
| `orbitClass` | enum | one of six documented classes |
| `altitudeKm` | km | representative altitude; positive |
| `inclinationDeg` | degrees | `[0, 180]` |
| `periodMinutes` | minutes | positive and consistent with representative semi-major axis |
| `swathWidthKm` | km | positive demonstration value |
| `nominalResolutionM` | metres | positive demonstration value |
| `offNadirLimitDeg` | degrees | `[0, 60]` in this catalogue |
| `status` | enum | nominal, commissioning, standby |
| `colorKey` | design token | palette key, not arbitrary color |
| `launchYear` | year | demonstrative only |
| `perigeeAltitudeKm`, `apogeeAltitudeKm` | km, optional | present for elliptical interpretation where relevant |

The uppercase `OmmElements` subset follows the fields consumed by `satellite.js`:

`OBJECT_NAME`, `OBJECT_ID`, `EPOCH`, `MEAN_MOTION`, `ECCENTRICITY`, `INCLINATION`, `RA_OF_ASC_NODE`, `ARG_OF_PERICENTER`, `MEAN_ANOMALY`, `EPHEMERIS_TYPE`, `CLASSIFICATION_TYPE`, `NORAD_CAT_ID`, `ELEMENT_SET_NO`, `REV_AT_EPOCH`, `BSTAR`, `MEAN_MOTION_DOT`, and `MEAN_MOTION_DDOT`.

These are OMM-like JSON values, not two-line element text. TLE checksums therefore do not apply. Validation covers parseability, finite numeric fields, epoch, uniqueness, allowed ranges, eccentricity `0 ≤ e < 1`, positive mean motion, and catalogue cross-references.

## Time

- Internal timestamps are JavaScript `Date` values representing UTC instants.
- Serialization uses ISO 8601 with `Z`.
- Display uses `YYYY-MM-DD HH:mm:ss UTC`.
- The frozen epoch is the reproducibility reference, not a claim of observation time.
- Leap seconds are not modelled explicitly by JavaScript `Date`.
- Timeline bounds must be finite and end after start.
- Sampled results record their step size; UI precision must not imply finer resolution.

## Frames and units

### Propagation frame

`satellite.js` returns position in kilometres and velocity in kilometres per second in its SGP4 inertial frame (commonly treated as TEME). The code-facing type is named `eciPositionKm` / `eciVelocityKmS` for a simple theatre API, but it must not be described as a high-precision J2000/ICRF transform.

### Earth-fixed frame

The project rotates the inertial position about the z-axis using Greenwich mean sidereal time:

```text
x_ecf =  cos(gmst) · x_eci + sin(gmst) · y_eci
y_ecf = -sin(gmst) · x_eci + cos(gmst) · y_eci
z_ecf =  z_eci
```

This is a GMST-based approximation. It omits polar motion, UT1–UTC corrections, precession/nutation frame rigor, and Earth-orientation parameters.

ECF axes:

- `+X`: equator, longitude 0°;
- `+Y`: equator, longitude 90° east;
- `+Z`: north pole;
- units: kilometres.

### Geodetic frame

WGS84 constants in `src/lib/orbit/geo.ts`:

- equatorial radius `a = 6378.137 km`;
- flattening `f = 1 / 298.257223563`;
- polar radius `b = a(1 − f)`;
- mean spherical radius for great-circle screening `6371.0088 km`.

Geodetic latitude is normal to the ellipsoid, not geocentric latitude. Longitude is east-positive and normalized to the half-open interval `[-180°, 180°)`. Altitude is kilometres above the smooth ellipsoid.

### Three.js scene frame

Three.js is Y-up. The renderer keeps inertial objects in an inertial scene and rotates the Earth mesh from GMST. `src/scene/sceneMath.ts` maps an inertial direction once:

```text
sceneX =  eciX
sceneY =  eciZ
sceneZ = -eciY
```

The normalized direction places the north pole on scene `+Y`. Earth uses the same axis convention and a `rotationY = GMST + π`; the extra half-turn is a documented texture-prime-meridian calibration, not an astronomical term. Surface markers are children of the rotating Earth group. Ground-track/AOI calculations still use the analytical ECI → ECF → geodetic path above.

The stage intentionally compresses altitude so LEO, highly elliptical, and geostationary samples remain readable in one frame:

```text
EarthRadiusScene = 2.62
altitudeKm = max(120, |eciPositionKm| − 6378.137)
offset = min(2.05, 0.34 + log10(1 + altitudeKm / 180) × 0.36)
visualRadius = EarthRadiusScene + offset
```

Therefore the anchor direction and simulated time are meaningful, but scene distance is not physically to scale. All selected markers, orbit vertices, camera targets, and illumination directions must use this same visual mapping; analytical altitude in telemetry always comes from kilometres, never by inverting the compressed display radius. Marker meshes may additionally use a bounded screen-space scale, but their visual anchor direction is not displaced.

## Propagation methods

### Primary: frozen OMM-like fields through SGP4

`src/lib/orbit/propagation.ts` converts each OMM-like record with `satellite.js/json2satrec` and propagates it locally with SGP4. Satrec instances are cached by immutable OMM object.

Method label:

`satellite.js SGP4 from frozen synthetic OMM-like elements`

Limitations:

- the fields were generated for this demo, not fitted observations;
- the epoch is frozen and error is expected to grow away from it;
- simplified Earth-orientation conversion is used for ground tracks;
- no manoeuvre, operational status, attitude, covariance, uncertainty, or live update exists;
- SGP4 is not a guarantee of meaningful accuracy for the highly elliptical/geostationary demonstration values.

### Deterministic fallback: two-body Kepler

If SGP4 conversion/propagation fails, or the fallback is explicitly requested, the app derives semi-major axis from mean motion, advances mean anomaly, solves Kepler’s equation with bounded Newton iterations, and rotates perifocal position/velocity by argument of pericentre, inclination, and RAAN.

Method label:

`Deterministic two-body Kepler approximation; ignores drag, oblateness and manoeuvres.`

It assumes fixed osculating elements and a point-mass Earth with `μ = 398600.4418 km³/s²`. It omits J2 and all other geopotential terms, atmospheric drag, solar/lunar perturbations, radiation pressure, precession, station-keeping, and manoeuvres. It is deterministic, not operational.

Every propagated result carries `method: "satellite.js-sgp4" | "deterministic-kepler"` so the UI/export can state which path produced it.

## Ground tracks

For each sampled UTC:

1. propagate the satellite;
2. rotate inertial position to ECF with GMST;
3. convert ECF to WGS84 geodetic latitude, longitude, and altitude;
4. retain UTC and object ID;
5. split rendered line segments when adjacent normalized longitudes cross the antimeridian.

Track interpolation must use unwrapped longitudes or vectors on the sphere/ellipsoid. Linear interpolation across normalized `179° → -179°` is forbidden because it draws through Greenwich.

The on-globe selected track spans one orbital period before and after the selected UTC with a bounded, period-derived step. The SVG export uses the same ±one-period span with a fixed 45-second step. These are independent of timeline range/quality in the current build.

## Sun and Moon

The primary scene lighting uses Astronomy Engine `GeoVector` values for local Sun/Moon directions. `src/lib/orbit/geo.ts` separately provides a deterministic low-order Meeus/NOAA-style solar calculation for the labelled subsolar point, AOI sun elevation, opportunity screening, and fallback use.

Solar fallback:

- derives mean longitude/anomaly from days since J2000;
- estimates ecliptic longitude and obliquity;
- derives right ascension/declination;
- combines right ascension with GMST for subsolar longitude.

It is sufficient for coarse AOI feasibility labels and a stable subsolar marker, but it is not a high-precision ephemeris. It omits full nutation, aberration detail, atmospheric refraction, terrain horizon, UT1/EOP corrections, and uncertainty. Because the light vector and labelled subsolar calculation use different approximation levels, a small visible boundary/marker discrepancy is possible and must not be presented with operational precision.

Solar elevation at an AOI is the angle between the approximate Sun direction and the local ellipsoid/spherical normal. Refraction is not applied; values around the horizon should be labelled approximate.

The sublunar point and lunar-shadow demonstration follow the same honesty rule. Lunar shadow is illustrative unless a documented umbra/penumbra intersection is implemented; it must never be labelled an eclipse prediction.

## Illumination and Earth shadow

`src/lib/orbit/illumination.ts` derives an approximate geocentric Earth-to-Sun direction from the deterministic subsolar calculation, transforms that unit direction into the inertial frame, and tests a propagated spacecraft against a cylindrical mean-Earth umbra. `classifyEarthIllumination` supplies the inspector/footprint `sunlit` or `eclipsed` state. `generateIlluminationBands` samples the selected satellite over the visible timeline range, merges adjacent equal states, and places a transition halfway between the two samples that bracket a state change.

Limitations:

- smooth ellipsoid/sphere only;
- no atmosphere/refraction;
- approximate Sun vector;
- no spacecraft size/attitude;
- boundaries are visually meaningful, not event-quality predictions.

Timeline illumination is binary (`sunlit`/`eclipsed`); it does not render atmospheric twilight or penumbra. The AOI inspector labels `DAYLIGHT` at `≥ 0°`, `TWILIGHT` at `> −6°` and `< 0°`, and `NIGHT` at `≤ −6°`. Sunlight Lab labels optical conditions `OPTICAL FEASIBLE` at `≥ 10°`, `LOW LIGHT` at `> −6°` and `< 10°`, and `DARKNESS` at `≤ −6°`. These are visual classifications; terrain and atmosphere can change real local light.

## Footprint model

`src/lib/footprint.ts` constructs a generic, demonstrative sensor cone and performs an analytical ray intersection with the WGS84 reference ellipsoid:

1. propagate the satellite, rotate its ECI position into ECF, and derive local radial/nadir/east/north directions;
2. rotate the boresight eastward by the selected off-nadir angle;
3. derive cross-track and along-track cone half-angles from swath, altitude, and a sensor-style aspect ratio;
4. sample 56 boundary rays in the current stage (the utility accepts a bounded 12–128 segments);
5. solve the quadratic ray intersection against equatorial radius `a` and polar radius `b`, dropping rays that miss the limb;
6. convert hits to WGS84 geodetic coordinates and render their fill, outline, and anchor.

`SensorFootprint` passes `satellite.swathWidthKm` directly into this calculation. The current sensor-style along-track aspects are optical 1.35, SAR 2.1, thermal 1.5, hyperspectral 1.25, weather 1.0, ocean 2.35, and communications 1.0. Sensor type also changes display color and opacity; optical/hyperspectral footprints receive an eclipse warning treatment. These are visualization semantics, not calibrated sensor physics.

The intersection is mathematically against the smooth WGS84 reference ellipsoid, but the cone remains generic rather than a payload model. It does not use a velocity-derived attitude frame or simulate focal length, detector layout, scanning law, attitude slew, roll dynamics, terrain, refraction, duty cycle, calibration, clouds as occluders, or a real instrument.

## AOI geometry

Supported serializable geometries:

- point: latitude/longitude;
- circle: center plus radius kilometres;
- rectangle: west/south/east/north degrees;
- polygon: ordered latitude/longitude vertices.

The globe editor caps newly drawn polygons at 12 vertices and exposes `Undo vertex` and `Finish polygon` after sufficient points exist. URL state and the lower-level AOI summary accept no more than 24 vertices so imported/restored state remains bounded.

Rules:

- latitude is in `[-90°, 90°]`;
- longitude is finite, unwrapped during editing, normalized on output;
- rectangle antimeridian crossing is explicit (`east < west` after normalization);
- polygon must contain at least 3 vertices; the current editor/module does not reject self-intersection, so such geometry remains an approximate centre/radius screen;
- circles require positive finite radius;
- area is approximate on an ellipsoid/sphere and displayed with matching precision.

## Opportunity windows

`src/lib/orbit/opportunities.ts` screens a sampled ground track against an approximate AOI centre/radius, half-swath, and off-nadir reach:

```text
offNadirReachKm ≈ tan(offNadirLimit) × representativeAltitude
candidate when groundDistance ≤ aoiRadius + halfSwath + offNadirReach
```

Consecutive candidates become a window. Start/end extend by half a sample step, clamped to the requested range. Peak is the maximum approximate overlap sample. Sun elevation uses the documented solar approximation. Synthetic cloud is a deterministic object/hour hash. Confidence is a simple overlap category, not statistical confidence.

Default screening step is 45 seconds; accepted range is 5–600 seconds. Coarse sampling can miss short windows or shift boundaries. Off-nadir reach uses representative altitude and does not optimize real attitude. Polygon/rectangle AOIs are reduced to an approximate centre and containing radius for screening.

Opportunity filters apply to sensor type, minimum sun elevation, maximum synthetic cloud, and minimum overlap. Export records the method and values used.

## Coverage Bloom

Coverage uses a deterministic pseudo-hex grid defined in `src/lib/orbit/coverage.ts`. A point maps to an offset row/column whose row height is `cellSizeDeg × √3 / 2`; longitude wraps across the antimeridian. Footprint coverage samples rings of surface points and deduplicates cells per observation.

The on-globe stage requests coverage from the orbit module worker for every member of constellation A and B over the selected timeline range, centred on the current simulated UTC-hour bucket. `6 h` and `24 h` use a 300-second step, `3 d` uses 600 seconds, and `7 d` uses 1,200 seconds. The worker generates the tracks, passes each catalogue swath to `accumulateTrackCoverage`, and returns the result. The display grid is 4°. A/B views use accumulated visit counts. Difference uses `compareCoverage`; ultraviolet encodes positive `visitsA - visitsB`, amber encodes negative values, and point brightness uses absolute magnitude.

Defaults:

- cell size: 4 degrees;
- sample step metadata: 60 seconds;
- permitted cell size: 0.25–30 degrees;
- intensity meaning: `observation-count`.

Each cell records visit count, first/last sampled visit, and mean interval between unique sampled visit times when available. A/B difference is:

```text
difference = visitsA - visitsB
```

This is not a true equal-area H3 product: cell size/area varies with latitude, ring sampling is approximate, time is discrete, and a `visit` means a sampled footprint touched a cell. Approximate revisit is not a guaranteed acquisition cadence. UI and exports must name grid size, sample step, range, constellation, quality, and seed.

The worker client does not currently expose progress or cooperative cancellation. A changed range/constellation/hour causes the React consumer to ignore the stale response, but the previous calculation may continue to completion in the single worker.

## Synthetic cloud and thermal layers

Synthetic cloud percentage is a deterministic hash of satellite ID and UTC hour bucket, bounded to `0–100`. It is not derived from meteorology, climate, imagery, or a forecast.

Thermal and other illustrative surface fields use fixed-seed procedural textures. Their legends say `Synthetic index` or equivalent; they must not use real physical units unless the generation method defines them.

## Validation gates

Unit tests must cover:

- exactly 36 unique objects and six valid constellations;
- schema/range/enum validation;
- frozen epoch parsing and OMM numeric fields;
- SGP4 success plus explicit Kepler fallback;
- finite ECI/ECF/geodetic values;
- WGS84 round-trip at equator, mid-latitude, poles, and altitude;
- longitude normalization including `180`, `-180`, and multiple wraps;
- ECI↔ECF rotation inverse within tolerance;
- antimeridian ground-track segmentation/interpolation;
- deterministic generator and cloud values;
- AOI validation and circle/rectangle/polygon summaries;
- opportunity filters and stable ordering;
- coverage cell wrap, determinism, A/B difference, and metadata;
- URL state validation against stable IDs;
- invalid date/NaN/propagation failure behaviour.

Numerical tolerances must match the method. Tests must not assert false operational precision merely to make snapshots stable.
