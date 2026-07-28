import type {
  CatalogueColorKey,
  Constellation,
  OrbitClass,
  OmmElements,
  SatelliteStatus,
  SensorType,
  SyntheticSatellite,
} from "../lib/orbit/types";

const EARTH_MU_KM3_S2 = 398_600.4418;
const EARTH_EQUATORIAL_RADIUS_KM = 6_378.137;
export const FROZEN_CATALOGUE_EPOCH = "2026-01-15T12:00:00.000Z";
export const CATALOGUE_DISCLOSURE =
  "Frozen synthetic catalogue — demonstrative orbital elements, sensors and operators; not a current or real fleet.";

interface ConstellationSeed {
  readonly id: string;
  readonly name: string;
  readonly operator: string;
  readonly orbitClass: OrbitClass;
  readonly colorKey: CatalogueColorKey;
  readonly baseInclinationDeg: number;
  readonly baseRaanDeg: number;
  readonly baseAltitudeKm: number;
  readonly eccentricity: number;
}

interface PayloadSeed {
  readonly name: string;
  readonly sensorType: SensorType;
  readonly swathWidthKm: number;
  readonly nominalResolutionM: number;
  readonly offNadirLimitDeg: number;
  readonly status: SatelliteStatus;
  readonly launchYear: number;
}

const CONSTELLATION_SEEDS: readonly ConstellationSeed[] = [
  {
    id: "aurora-lens",
    name: "Aurora Lens",
    operator: "Halcyon Optics",
    orbitClass: "sun-synchronous",
    colorKey: "aurora-cyan",
    baseInclinationDeg: 97.55,
    baseRaanDeg: 18,
    baseAltitudeKm: 545,
    eccentricity: 0.0012,
  },
  {
    id: "crown-polar",
    name: "Crown Polar",
    operator: "Northglass Systems",
    orbitClass: "polar",
    colorKey: "moon-white",
    baseInclinationDeg: 89.7,
    baseRaanDeg: 51,
    baseAltitudeKm: 710,
    eccentricity: 0.0021,
  },
  {
    id: "meridian-arc",
    name: "Meridian Arc",
    operator: "Kestrel Meridian",
    orbitClass: "mid-inclination",
    colorKey: "ultraviolet",
    baseInclinationDeg: 53.2,
    baseRaanDeg: 87,
    baseAltitudeKm: 820,
    eccentricity: 0.004,
  },
  {
    id: "equator-tide",
    name: "Equator Tide",
    operator: "Pelagic Signal Works",
    orbitClass: "equatorial",
    colorKey: "solar-amber",
    baseInclinationDeg: 3.5,
    baseRaanDeg: 124,
    baseAltitudeKm: 620,
    eccentricity: 0.0018,
  },
  {
    id: "apogee-lantern",
    name: "Apogee Lantern",
    operator: "Vesper Apogee Lab",
    orbitClass: "highly-elliptical",
    colorKey: "critical-red",
    baseInclinationDeg: 63.4,
    baseRaanDeg: 162,
    baseAltitudeKm: 20_180,
    eccentricity: 0.63,
  },
  {
    id: "stillpoint-array",
    name: "Stillpoint Array",
    operator: "Aster Loom",
    orbitClass: "geostationary",
    colorKey: "orbit-gray",
    baseInclinationDeg: 0.15,
    baseRaanDeg: 210,
    baseAltitudeKm: 35_786,
    eccentricity: 0.00012,
  },
] as const;

const PAYLOADS: readonly (readonly PayloadSeed[])[] = [
  [
    { name: "Iris", sensorType: "optical", swathWidthKm: 18, nominalResolutionM: 0.8, offNadirLimitDeg: 28, status: "nominal", launchYear: 2021 },
    { name: "Prism", sensorType: "hyperspectral", swathWidthKm: 12, nominalResolutionM: 9, offNadirLimitDeg: 20, status: "nominal", launchYear: 2022 },
    { name: "Ember", sensorType: "thermal", swathWidthKm: 54, nominalResolutionM: 42, offNadirLimitDeg: 24, status: "nominal", launchYear: 2022 },
    { name: "Quill", sensorType: "sar", swathWidthKm: 72, nominalResolutionM: 4.5, offNadirLimitDeg: 35, status: "commissioning", launchYear: 2024 },
    { name: "Gleam", sensorType: "optical", swathWidthKm: 24, nominalResolutionM: 1.4, offNadirLimitDeg: 30, status: "nominal", launchYear: 2023 },
    { name: "Veil", sensorType: "weather", swathWidthKm: 920, nominalResolutionM: 750, offNadirLimitDeg: 12, status: "standby", launchYear: 2020 },
  ],
  [
    { name: "Rook", sensorType: "sar", swathWidthKm: 110, nominalResolutionM: 8, offNadirLimitDeg: 38, status: "nominal", launchYear: 2020 },
    { name: "Current", sensorType: "ocean", swathWidthKm: 360, nominalResolutionM: 280, offNadirLimitDeg: 22, status: "nominal", launchYear: 2021 },
    { name: "Nimbus", sensorType: "weather", swathWidthKm: 1_280, nominalResolutionM: 1_000, offNadirLimitDeg: 16, status: "nominal", launchYear: 2019 },
    { name: "Snowdrop", sensorType: "optical", swathWidthKm: 42, nominalResolutionM: 2.5, offNadirLimitDeg: 26, status: "commissioning", launchYear: 2025 },
    { name: "Furnace", sensorType: "thermal", swathWidthKm: 88, nominalResolutionM: 65, offNadirLimitDeg: 25, status: "nominal", launchYear: 2022 },
    { name: "Spectrum", sensorType: "hyperspectral", swathWidthKm: 20, nominalResolutionM: 14, offNadirLimitDeg: 18, status: "standby", launchYear: 2023 },
  ],
  [
    { name: "Lumen", sensorType: "optical", swathWidthKm: 34, nominalResolutionM: 1.8, offNadirLimitDeg: 32, status: "nominal", launchYear: 2022 },
    { name: "Anvil", sensorType: "sar", swathWidthKm: 95, nominalResolutionM: 6, offNadirLimitDeg: 41, status: "nominal", launchYear: 2021 },
    { name: "Cinder", sensorType: "thermal", swathWidthKm: 76, nominalResolutionM: 55, offNadirLimitDeg: 25, status: "nominal", launchYear: 2020 },
    { name: "Chroma", sensorType: "hyperspectral", swathWidthKm: 28, nominalResolutionM: 17, offNadirLimitDeg: 22, status: "commissioning", launchYear: 2024 },
    { name: "Gyre", sensorType: "ocean", swathWidthKm: 460, nominalResolutionM: 320, offNadirLimitDeg: 20, status: "nominal", launchYear: 2019 },
    { name: "Relay", sensorType: "communications", swathWidthKm: 1_100, nominalResolutionM: 10_000, offNadirLimitDeg: 45, status: "standby", launchYear: 2018 },
  ],
  [
    { name: "Drift", sensorType: "ocean", swathWidthKm: 520, nominalResolutionM: 410, offNadirLimitDeg: 25, status: "nominal", launchYear: 2021 },
    { name: "Monsoon", sensorType: "weather", swathWidthKm: 1_600, nominalResolutionM: 1_400, offNadirLimitDeg: 15, status: "nominal", launchYear: 2020 },
    { name: "Whisper", sensorType: "communications", swathWidthKm: 1_800, nominalResolutionM: 12_000, offNadirLimitDeg: 50, status: "nominal", launchYear: 2018 },
    { name: "Glint", sensorType: "optical", swathWidthKm: 48, nominalResolutionM: 3.2, offNadirLimitDeg: 28, status: "commissioning", launchYear: 2025 },
    { name: "Trawl", sensorType: "sar", swathWidthKm: 135, nominalResolutionM: 12, offNadirLimitDeg: 43, status: "nominal", launchYear: 2022 },
    { name: "Sirocco", sensorType: "thermal", swathWidthKm: 105, nominalResolutionM: 90, offNadirLimitDeg: 27, status: "standby", launchYear: 2019 },
  ],
  [
    { name: "Farcall", sensorType: "communications", swathWidthKm: 5_400, nominalResolutionM: 25_000, offNadirLimitDeg: 55, status: "nominal", launchYear: 2017 },
    { name: "Tempest", sensorType: "weather", swathWidthKm: 2_000, nominalResolutionM: 2_200, offNadirLimitDeg: 18, status: "nominal", launchYear: 2020 },
    { name: "Nightjar", sensorType: "sar", swathWidthKm: 210, nominalResolutionM: 18, offNadirLimitDeg: 46, status: "nominal", launchYear: 2021 },
    { name: "Pyre", sensorType: "thermal", swathWidthKm: 150, nominalResolutionM: 130, offNadirLimitDeg: 30, status: "commissioning", launchYear: 2024 },
    { name: "Tessera", sensorType: "hyperspectral", swathWidthKm: 40, nominalResolutionM: 24, offNadirLimitDeg: 20, status: "nominal", launchYear: 2023 },
    { name: "Undertow", sensorType: "ocean", swathWidthKm: 680, nominalResolutionM: 510, offNadirLimitDeg: 25, status: "standby", launchYear: 2018 },
  ],
  [
    { name: "Beacon", sensorType: "weather", swathWidthKm: 5_800, nominalResolutionM: 2_000, offNadirLimitDeg: 8, status: "nominal", launchYear: 2016 },
    { name: "Chorus", sensorType: "communications", swathWidthKm: 7_200, nominalResolutionM: 30_000, offNadirLimitDeg: 8, status: "nominal", launchYear: 2017 },
    { name: "Bluewatch", sensorType: "ocean", swathWidthKm: 4_200, nominalResolutionM: 1_800, offNadirLimitDeg: 7, status: "nominal", launchYear: 2018 },
    { name: "Hearth", sensorType: "thermal", swathWidthKm: 3_600, nominalResolutionM: 1_600, offNadirLimitDeg: 7, status: "standby", launchYear: 2019 },
    { name: "Opal", sensorType: "hyperspectral", swathWidthKm: 1_900, nominalResolutionM: 450, offNadirLimitDeg: 5, status: "commissioning", launchYear: 2025 },
    { name: "Sentinel", sensorType: "optical", swathWidthKm: 2_600, nominalResolutionM: 280, offNadirLimitDeg: 6, status: "nominal", launchYear: 2021 },
  ],
] as const;

function deepFreeze<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      deepFreeze(nested);
    }
    Object.freeze(value);
  }
  return value;
}

function periodFromSemiMajorAxisMinutes(semiMajorAxisKm: number): number {
  return (2 * Math.PI * Math.sqrt(semiMajorAxisKm ** 3 / EARTH_MU_KM3_S2)) / 60;
}

function buildOmm(
  constellation: ConstellationSeed,
  payload: PayloadSeed,
  constellationIndex: number,
  slotIndex: number,
  catalogueIndex: number,
  altitudeKm: number,
  inclinationDeg: number,
): OmmElements {
  const semiMajorAxisKm = EARTH_EQUATORIAL_RADIUS_KM + altitudeKm;
  const periodMinutes = periodFromSemiMajorAxisMinutes(semiMajorAxisKm);
  const raanDeg = (constellation.baseRaanDeg + slotIndex * (360 / 6)) % 360;
  const argumentOfPericenterDeg =
    constellation.orbitClass === "highly-elliptical" ? 270 : (slotIndex * 31 + constellationIndex * 7) % 360;
  const meanAnomalyDeg = (slotIndex * 60 + constellationIndex * 13) % 360;
  const internationalPiece = String.fromCharCode(65 + slotIndex);
  const displayName =
    catalogueIndex === 0
      ? "IRIS-07"
      : `${constellation.name} ${payload.name}`;

  return {
    OBJECT_NAME: displayName,
    OBJECT_ID: `${payload.launchYear}-${String(901 + constellationIndex).padStart(3, "0")}${internationalPiece}`,
    EPOCH: FROZEN_CATALOGUE_EPOCH,
    MEAN_MOTION: (1_440 / periodMinutes).toFixed(8),
    ECCENTRICITY: constellation.eccentricity.toFixed(7),
    INCLINATION: inclinationDeg.toFixed(4),
    RA_OF_ASC_NODE: raanDeg.toFixed(4),
    ARG_OF_PERICENTER: argumentOfPericenterDeg.toFixed(4),
    MEAN_ANOMALY: meanAnomalyDeg.toFixed(4),
    EPHEMERIS_TYPE: "0",
    CLASSIFICATION_TYPE: "U",
    NORAD_CAT_ID: String(99_001 + catalogueIndex),
    ELEMENT_SET_NO: "1",
    REV_AT_EPOCH: String(120 + catalogueIndex * 17),
    BSTAR: "0.0000100",
    MEAN_MOTION_DOT: "0.00000000",
    MEAN_MOTION_DDOT: "0.0000000000000",
  };
}

function buildSatellite(
  constellation: ConstellationSeed,
  payload: PayloadSeed,
  constellationIndex: number,
  slotIndex: number,
): SyntheticSatellite {
  const catalogueIndex = constellationIndex * 6 + slotIndex;
  const altitudeOffsetKm =
    constellation.orbitClass === "geostationary"
      ? (slotIndex - 2.5) * 0.8
      : constellation.orbitClass === "highly-elliptical"
        ? (slotIndex - 2.5) * 260
        : (slotIndex - 2.5) * 12;
  const altitudeKm = Number((constellation.baseAltitudeKm + altitudeOffsetKm).toFixed(3));
  const inclinationOffset =
    constellation.orbitClass === "geostationary" ? slotIndex * 0.07 : (slotIndex - 2.5) * 0.08;
  const inclinationDeg = Number((constellation.baseInclinationDeg + inclinationOffset).toFixed(4));
  const semiMajorAxisKm = EARTH_EQUATORIAL_RADIUS_KM + altitudeKm;
  const periodMinutes = Number(periodFromSemiMajorAxisMinutes(semiMajorAxisKm).toFixed(4));
  const id =
    catalogueIndex === 0
      ? "iris-07"
      : `${constellation.id}-${String(slotIndex + 1).padStart(2, "0")}`;
  const name =
    catalogueIndex === 0
      ? "IRIS-07"
      : `${constellation.name} ${payload.name}`;
  const eccentricity = constellation.eccentricity;
  const perigeeAltitudeKm =
    constellation.orbitClass === "highly-elliptical"
      ? Number((semiMajorAxisKm * (1 - eccentricity) - EARTH_EQUATORIAL_RADIUS_KM).toFixed(2))
      : undefined;
  const apogeeAltitudeKm =
    constellation.orbitClass === "highly-elliptical"
      ? Number((semiMajorAxisKm * (1 + eccentricity) - EARTH_EQUATORIAL_RADIUS_KM).toFixed(2))
      : undefined;

  return deepFreeze({
    id,
    name,
    operator: constellation.operator,
    constellationId: constellation.id,
    constellationName: constellation.name,
    omm: buildOmm(
      constellation,
      payload,
      constellationIndex,
      slotIndex,
      catalogueIndex,
      altitudeKm,
      inclinationDeg,
    ),
    sensorType: payload.sensorType,
    orbitClass: constellation.orbitClass,
    altitudeKm,
    inclinationDeg,
    periodMinutes,
    swathWidthKm: payload.swathWidthKm,
    nominalResolutionM: payload.nominalResolutionM,
    offNadirLimitDeg: payload.offNadirLimitDeg,
    status: payload.status,
    colorKey: constellation.colorKey,
    launchYear: payload.launchYear,
    ...(perigeeAltitudeKm === undefined ? {} : { perigeeAltitudeKm }),
    ...(apogeeAltitudeKm === undefined ? {} : { apogeeAltitudeKm }),
  });
}

export const syntheticCatalogue: readonly SyntheticSatellite[] = deepFreeze(
  CONSTELLATION_SEEDS.flatMap((constellation, constellationIndex) =>
    PAYLOADS[constellationIndex].map((payload, slotIndex) =>
      buildSatellite(constellation, payload, constellationIndex, slotIndex),
    ),
  ),
);

export const constellations: readonly Constellation[] = deepFreeze(
  CONSTELLATION_SEEDS.map((constellation) => ({
    id: constellation.id,
    name: constellation.name,
    operator: constellation.operator,
    orbitClass: constellation.orbitClass,
    colorKey: constellation.colorKey,
    satelliteIds: syntheticCatalogue
      .filter((satellite) => satellite.constellationId === constellation.id)
      .map((satellite) => satellite.id),
  })),
);

export const satellitesById: ReadonlyMap<string, SyntheticSatellite> = new Map(
  syntheticCatalogue.map((satellite) => [satellite.id, satellite]),
);

export function getSatelliteById(id: string): SyntheticSatellite | undefined {
  return satellitesById.get(id);
}

export function getConstellationSatellites(constellationId: string): readonly SyntheticSatellite[] {
  return syntheticCatalogue.filter((satellite) => satellite.constellationId === constellationId);
}

export type { SyntheticSatellite } from "../lib/orbit/types";
