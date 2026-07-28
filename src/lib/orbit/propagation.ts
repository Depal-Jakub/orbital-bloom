import {
  json2satrec,
  propagate as satelliteJsPropagate,
} from "satellite.js";

import type {
  OmmElements,
  PropagatedState,
  SyntheticSatellite,
  Vector3,
} from "./types";

export const KEPLER_METHOD_DESCRIPTION =
  "Deterministic two-body Kepler approximation; ignores drag, oblateness and manoeuvres.";

const EARTH_MU_KM3_S2 = 398_600.4418;
const TWO_PI = Math.PI * 2;
const satrecCache = new WeakMap<
  object,
  ReturnType<typeof json2satrec>
>();

function normalizedRadians(value: number): number {
  return ((value % TWO_PI) + TWO_PI) % TWO_PI;
}

function rotatePerifocalToEci(
  vector: Vector3,
  raan: number,
  inclination: number,
  argumentOfPericenter: number,
): Vector3 {
  const cosRaan = Math.cos(raan);
  const sinRaan = Math.sin(raan);
  const cosInclination = Math.cos(inclination);
  const sinInclination = Math.sin(inclination);
  const cosArgument = Math.cos(argumentOfPericenter);
  const sinArgument = Math.sin(argumentOfPericenter);

  const m11 =
    cosRaan * cosArgument -
    sinRaan * sinArgument * cosInclination;
  const m12 =
    -cosRaan * sinArgument -
    sinRaan * cosArgument * cosInclination;
  const m21 =
    sinRaan * cosArgument +
    cosRaan * sinArgument * cosInclination;
  const m22 =
    -sinRaan * sinArgument +
    cosRaan * cosArgument * cosInclination;
  const m31 = sinArgument * sinInclination;
  const m32 = cosArgument * sinInclination;

  return {
    x: m11 * vector.x + m12 * vector.y,
    y: m21 * vector.x + m22 * vector.y,
    z: m31 * vector.x + m32 * vector.y,
  };
}

function solveEccentricAnomaly(
  meanAnomaly: number,
  eccentricity: number,
): number {
  let eccentricAnomaly =
    eccentricity < 0.8 ? meanAnomaly : Math.PI;
  for (let iteration = 0; iteration < 15; iteration += 1) {
    const residual =
      eccentricAnomaly -
      eccentricity * Math.sin(eccentricAnomaly) -
      meanAnomaly;
    const derivative =
      1 - eccentricity * Math.cos(eccentricAnomaly);
    const correction = residual / derivative;
    eccentricAnomaly -= correction;
    if (Math.abs(correction) < 1e-12) {
      break;
    }
  }
  return eccentricAnomaly;
}

function parseEpoch(epoch: string): Date {
  const at = new Date(epoch);
  if (!Number.isFinite(at.getTime())) {
    throw new RangeError(`Invalid OMM epoch: ${epoch}`);
  }
  return at;
}

export function propagateKepler(
  omm: OmmElements,
  at: Date,
): PropagatedState {
  if (!Number.isFinite(at.getTime())) {
    throw new RangeError("Propagation date must be valid.");
  }

  const meanMotionRevolutionsPerDay = Number(omm.MEAN_MOTION);
  const eccentricity = Number(omm.ECCENTRICITY);
  const inclination = (Number(omm.INCLINATION) * Math.PI) / 180;
  const raan = (Number(omm.RA_OF_ASC_NODE) * Math.PI) / 180;
  const argumentOfPericenter =
    (Number(omm.ARG_OF_PERICENTER) * Math.PI) / 180;
  const meanAnomalyAtEpoch =
    (Number(omm.MEAN_ANOMALY) * Math.PI) / 180;
  const meanMotionRadiansPerSecond =
    (meanMotionRevolutionsPerDay * TWO_PI) / 86_400;
  const semiMajorAxisKm = Math.cbrt(
    EARTH_MU_KM3_S2 / meanMotionRadiansPerSecond ** 2,
  );
  const secondsSinceEpoch =
    (at.getTime() - parseEpoch(omm.EPOCH).getTime()) / 1_000;
  const meanAnomaly = normalizedRadians(
    meanAnomalyAtEpoch +
      meanMotionRadiansPerSecond * secondsSinceEpoch,
  );
  const eccentricAnomaly = solveEccentricAnomaly(
    meanAnomaly,
    eccentricity,
  );
  const denominator =
    1 - eccentricity * Math.cos(eccentricAnomaly);
  const sqrtOneMinusESquared = Math.sqrt(
    1 - eccentricity ** 2,
  );
  const positionPerifocal: Vector3 = {
    x:
      semiMajorAxisKm *
      (Math.cos(eccentricAnomaly) - eccentricity),
    y:
      semiMajorAxisKm *
      sqrtOneMinusESquared *
      Math.sin(eccentricAnomaly),
    z: 0,
  };
  const velocityScale =
    (meanMotionRadiansPerSecond * semiMajorAxisKm) / denominator;
  const velocityPerifocal: Vector3 = {
    x: -velocityScale * Math.sin(eccentricAnomaly),
    y:
      velocityScale *
      sqrtOneMinusESquared *
      Math.cos(eccentricAnomaly),
    z: 0,
  };

  return {
    at: new Date(at),
    eciPositionKm: rotatePerifocalToEci(
      positionPerifocal,
      raan,
      inclination,
      argumentOfPericenter,
    ),
    eciVelocityKmS: rotatePerifocalToEci(
      velocityPerifocal,
      raan,
      inclination,
      argumentOfPericenter,
    ),
    method: "deterministic-kepler",
  };
}

export function propagateOmm(
  omm: OmmElements,
  at: Date,
  preferredMethod:
    | "satellite.js-sgp4"
    | "deterministic-kepler" = "satellite.js-sgp4",
): PropagatedState {
  if (preferredMethod === "deterministic-kepler") {
    return propagateKepler(omm, at);
  }

  try {
    let satrec = satrecCache.get(omm);
    if (!satrec) {
      satrec = json2satrec(
        omm as unknown as Parameters<typeof json2satrec>[0],
      );
      satrecCache.set(omm, satrec);
    }
    const propagated = satelliteJsPropagate(satrec, at);
    if (
      propagated &&
      propagated.position &&
      propagated.velocity &&
      typeof propagated.position !== "boolean" &&
      typeof propagated.velocity !== "boolean"
    ) {
      return {
        at: new Date(at),
        eciPositionKm: {
          x: propagated.position.x,
          y: propagated.position.y,
          z: propagated.position.z,
        },
        eciVelocityKmS: {
          x: propagated.velocity.x,
          y: propagated.velocity.y,
          z: propagated.velocity.z,
        },
        method: "satellite.js-sgp4",
      };
    }
  } catch {
    // Frozen synthetic OMM data is allowed to fall back to the named method.
  }

  return propagateKepler(omm, at);
}

export function propagateSatellite(
  satellite: SyntheticSatellite,
  at: Date,
  preferredMethod:
    | "satellite.js-sgp4"
    | "deterministic-kepler" = "satellite.js-sgp4",
): PropagatedState {
  return propagateOmm(satellite.omm, at, preferredMethod);
}

export function propagateCatalogueAt(
  satellites: readonly SyntheticSatellite[],
  at: Date,
  preferredMethod:
    | "satellite.js-sgp4"
    | "deterministic-kepler" = "satellite.js-sgp4",
): Float64Array {
  const positions = new Float64Array(satellites.length * 6);
  satellites.forEach((satellite, index) => {
    const state = propagateSatellite(
      satellite,
      at,
      preferredMethod,
    );
    const offset = index * 6;
    positions[offset] = state.eciPositionKm.x;
    positions[offset + 1] = state.eciPositionKm.y;
    positions[offset + 2] = state.eciPositionKm.z;
    positions[offset + 3] = state.eciVelocityKmS.x;
    positions[offset + 4] = state.eciVelocityKmS.y;
    positions[offset + 5] = state.eciVelocityKmS.z;
  });
  return positions;
}
