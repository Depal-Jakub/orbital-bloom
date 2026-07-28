import type {
  Constellation,
  OmmElements,
  OrbitClass,
  SensorType,
  SyntheticSatellite,
} from "./types";

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

const REQUIRED_OMM_FIELDS: readonly (keyof OmmElements)[] = [
  "OBJECT_NAME",
  "OBJECT_ID",
  "EPOCH",
  "MEAN_MOTION",
  "ECCENTRICITY",
  "INCLINATION",
  "RA_OF_ASC_NODE",
  "ARG_OF_PERICENTER",
  "MEAN_ANOMALY",
  "EPHEMERIS_TYPE",
  "CLASSIFICATION_TYPE",
  "NORAD_CAT_ID",
  "ELEMENT_SET_NO",
  "REV_AT_EPOCH",
  "BSTAR",
  "MEAN_MOTION_DOT",
  "MEAN_MOTION_DDOT",
];

const SENSOR_TYPES: readonly SensorType[] = [
  "optical",
  "sar",
  "thermal",
  "hyperspectral",
  "weather",
  "ocean",
  "communications",
];

const ORBIT_CLASSES: readonly OrbitClass[] = [
  "sun-synchronous",
  "polar",
  "mid-inclination",
  "equatorial",
  "highly-elliptical",
  "geostationary",
];

function rangeIssue(
  issues: ValidationIssue[],
  path: string,
  value: number,
  minimum: number,
  maximum: number,
  maximumInclusive = true,
): void {
  const outside =
    !Number.isFinite(value) ||
    value < minimum ||
    (maximumInclusive ? value > maximum : value >= maximum);
  if (outside) {
    issues.push({
      path,
      message: `Expected ${minimum}..${maximum}${maximumInclusive ? " inclusive" : " (upper bound exclusive)"}, received ${String(value)}.`,
    });
  }
}

export function validateOmm(
  omm: OmmElements,
  path = "omm",
): readonly ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const field of REQUIRED_OMM_FIELDS) {
    if (
      typeof omm[field] !== "string" ||
      String(omm[field]).length === 0
    ) {
      issues.push({
        path: `${path}.${field}`,
        message: "Required non-empty OMM string is missing.",
      });
    }
  }
  const epoch = new Date(omm.EPOCH);
  if (
    !Number.isFinite(epoch.getTime()) ||
    epoch.getUTCFullYear() < 2000 ||
    epoch.getUTCFullYear() > 2100 ||
    !omm.EPOCH.endsWith("Z")
  ) {
    issues.push({
      path: `${path}.EPOCH`,
      message:
        "Epoch must be a valid Z-suffixed UTC date from 2000 through 2100.",
    });
  }
  if (!/^\d{4}-\d{3}[A-Z]{1,3}$/.test(omm.OBJECT_ID)) {
    issues.push({
      path: `${path}.OBJECT_ID`,
      message:
        "Synthetic OMM object id must use YYYY-NNNP international-designator form.",
    });
  }
  if (!/^\d{5,6}$/.test(omm.NORAD_CAT_ID)) {
    issues.push({
      path: `${path}.NORAD_CAT_ID`,
      message: "Synthetic catalogue number must contain 5 or 6 digits.",
    });
  }
  rangeIssue(
    issues,
    `${path}.MEAN_MOTION`,
    Number(omm.MEAN_MOTION),
    0.1,
    18,
  );
  rangeIssue(
    issues,
    `${path}.ECCENTRICITY`,
    Number(omm.ECCENTRICITY),
    0,
    1,
    false,
  );
  rangeIssue(
    issues,
    `${path}.INCLINATION`,
    Number(omm.INCLINATION),
    0,
    180,
  );
  for (const field of [
    "RA_OF_ASC_NODE",
    "ARG_OF_PERICENTER",
    "MEAN_ANOMALY",
  ] as const) {
    rangeIssue(
      issues,
      `${path}.${field}`,
      Number(omm[field]),
      0,
      360,
      false,
    );
  }
  if (omm.CLASSIFICATION_TYPE !== "U") {
    issues.push({
      path: `${path}.CLASSIFICATION_TYPE`,
      message: "Synthetic public examples must be unclassified (U).",
    });
  }
  if (omm.EPHEMERIS_TYPE !== "0") {
    issues.push({
      path: `${path}.EPHEMERIS_TYPE`,
      message: "Expected OMM ephemeris type 0.",
    });
  }
  for (const field of [
    "BSTAR",
    "MEAN_MOTION_DOT",
    "MEAN_MOTION_DDOT",
  ] as const) {
    if (!Number.isFinite(Number(omm[field]))) {
      issues.push({
        path: `${path}.${field}`,
        message: "OMM numeric string must be finite.",
      });
    }
  }
  return issues;
}

export function validateSatellite(
  satellite: SyntheticSatellite,
  path = "satellite",
): readonly ValidationIssue[] {
  const issues = [...validateOmm(satellite.omm, `${path}.omm`)];
  rangeIssue(
    issues,
    `${path}.altitudeKm`,
    satellite.altitudeKm,
    100,
    50_000,
  );
  rangeIssue(
    issues,
    `${path}.inclinationDeg`,
    satellite.inclinationDeg,
    0,
    180,
  );
  rangeIssue(
    issues,
    `${path}.periodMinutes`,
    satellite.periodMinutes,
    60,
    2_000,
  );
  rangeIssue(
    issues,
    `${path}.swathWidthKm`,
    satellite.swathWidthKm,
    1,
    20_000,
  );
  rangeIssue(
    issues,
    `${path}.nominalResolutionM`,
    satellite.nominalResolutionM,
    0.01,
    100_000,
  );
  rangeIssue(
    issues,
    `${path}.offNadirLimitDeg`,
    satellite.offNadirLimitDeg,
    0,
    70,
  );
  rangeIssue(
    issues,
    `${path}.launchYear`,
    satellite.launchYear,
    2000,
    2030,
  );
  const ommPeriodMinutes = 1_440 / Number(satellite.omm.MEAN_MOTION);
  if (
    Number.isFinite(ommPeriodMinutes) &&
    Math.abs(ommPeriodMinutes - satellite.periodMinutes) > 0.02
  ) {
    issues.push({
      path: `${path}.periodMinutes`,
      message:
        "Period does not agree with OMM mean motion within 0.02 minute.",
    });
  }
  if (satellite.name !== satellite.omm.OBJECT_NAME) {
    issues.push({
      path: `${path}.name`,
      message: "Display name must match OMM OBJECT_NAME.",
    });
  }
  if (
    !Object.isFrozen(satellite) ||
    !Object.isFrozen(satellite.omm)
  ) {
    issues.push({
      path,
      message: "Synthetic satellite and nested OMM must be frozen.",
    });
  }
  return issues;
}

export function validateCatalogue(
  catalogue: readonly SyntheticSatellite[],
  constellations: readonly Constellation[],
): readonly ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (catalogue.length !== 36) {
    issues.push({
      path: "catalogue",
      message: `Expected exactly 36 objects; received ${catalogue.length}.`,
    });
  }
  if (constellations.length !== 6) {
    issues.push({
      path: "constellations",
      message: `Expected exactly 6 constellations; received ${constellations.length}.`,
    });
  }
  if (!Object.isFrozen(catalogue)) {
    issues.push({
      path: "catalogue",
      message: "Catalogue array must be frozen.",
    });
  }
  if (!Object.isFrozen(constellations)) {
    issues.push({
      path: "constellations",
      message: "Constellation array must be frozen.",
    });
  }

  const ids = new Set<string>();
  const objectIds = new Set<string>();
  catalogue.forEach((satellite, index) => {
    issues.push(
      ...validateSatellite(satellite, `catalogue[${index}]`),
    );
    if (ids.has(satellite.id)) {
      issues.push({
        path: `catalogue[${index}].id`,
        message: `Duplicate id ${satellite.id}.`,
      });
    }
    ids.add(satellite.id);
    if (objectIds.has(satellite.omm.OBJECT_ID)) {
      issues.push({
        path: `catalogue[${index}].omm.OBJECT_ID`,
        message: `Duplicate OMM object id ${satellite.omm.OBJECT_ID}.`,
      });
    }
    objectIds.add(satellite.omm.OBJECT_ID);
  });

  const catalogueConstellationIds = new Set(
    catalogue.map((satellite) => satellite.constellationId),
  );
  for (const constellation of constellations) {
    const matching = catalogue.filter(
      (satellite) =>
        satellite.constellationId === constellation.id,
    );
    if (matching.length !== 6) {
      issues.push({
        path: `constellations.${constellation.id}`,
        message: `Expected 6 members; received ${matching.length}.`,
      });
    }
    if (
      constellation.satelliteIds.some(
        (satelliteId) => !ids.has(satelliteId),
      )
    ) {
      issues.push({
        path: `constellations.${constellation.id}.satelliteIds`,
        message: "Constellation references an unknown satellite.",
      });
    }
  }
  if (catalogueConstellationIds.size !== 6) {
    issues.push({
      path: "catalogue.constellationId",
      message: "Catalogue must contain exactly six constellation ids.",
    });
  }
  const epochs = new Set(
    catalogue.map((satellite) => satellite.omm.EPOCH),
  );
  if (epochs.size !== 1) {
    issues.push({
      path: "catalogue.omm.EPOCH",
      message:
        "All deterministic demo records must share one frozen epoch.",
    });
  }
  for (const sensorType of SENSOR_TYPES) {
    if (
      !catalogue.some(
        (satellite) => satellite.sensorType === sensorType,
      )
    ) {
      issues.push({
        path: "catalogue.sensorType",
        message: `Missing required sensor category ${sensorType}.`,
      });
    }
  }
  for (const orbitClass of ORBIT_CLASSES) {
    if (
      !catalogue.some(
        (satellite) => satellite.orbitClass === orbitClass,
      )
    ) {
      issues.push({
        path: "catalogue.orbitClass",
        message: `Missing required orbit class ${orbitClass}.`,
      });
    }
  }
  return issues;
}

export function assertValidCatalogue(
  catalogue: readonly SyntheticSatellite[],
  constellations: readonly Constellation[],
): void {
  const issues = validateCatalogue(catalogue, constellations);
  if (issues.length > 0) {
    throw new Error(
      `Invalid frozen synthetic catalogue:\n${issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n")}`,
    );
  }
}
