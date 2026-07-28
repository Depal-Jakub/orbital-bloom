import {
  approximateSubsolarPoint,
  degreesToRadians,
  ecfToEci,
  MEAN_EARTH_RADIUS_KM,
} from "./geo";
import { propagateSatellite } from "./propagation";
import type { SyntheticSatellite, Vector3 } from "./types";

export type IlluminationState = "sunlit" | "eclipsed";

export interface IlluminationBand {
  readonly state: IlluminationState;
  readonly start: Date;
  readonly end: Date;
  readonly durationSeconds: number;
}

export interface IlluminationSamplingOptions {
  readonly stepSeconds?: number;
  readonly maximumSamples?: number;
  readonly earthRadiusKm?: number;
  readonly preferredMethod?:
    | "satellite.js-sgp4"
    | "deterministic-kepler";
}

/**
 * Approximate geocentric Earth-to-Sun direction in the ECI frame.
 *
 * The direction reuses the deterministic low-order subsolar calculation. It
 * is suitable for theatre illumination and eclipse bands, not mission
 * operations or precision attitude planning.
 */
export function approximateSunEciUnitDirection(at: Date): Vector3 {
  const subsolar = approximateSubsolarPoint(at);
  const latitude = degreesToRadians(subsolar.latitudeDeg);
  const longitude = degreesToRadians(subsolar.longitudeDeg);
  const cosLatitude = Math.cos(latitude);
  const ecfDirection = {
    x: cosLatitude * Math.cos(longitude),
    y: cosLatitude * Math.sin(longitude),
    z: Math.sin(latitude),
  };
  const eciDirection = ecfToEci(ecfDirection, at);
  const magnitude = Math.hypot(
    eciDirection.x,
    eciDirection.y,
    eciDirection.z,
  );
  return {
    x: eciDirection.x / magnitude,
    y: eciDirection.y / magnitude,
    z: eciDirection.z / magnitude,
  };
}

/**
 * Tests a propagated ECI position against a cylindrical mean-Earth umbra.
 *
 * This deliberately omits penumbra and the finite distance/diameter of the
 * Sun. The mean WGS84 Earth radius is the default and may be overridden for
 * deterministic geometry tests.
 */
export function isInEarthUmbra(
  eciPositionKm: Vector3,
  sunEciUnitDirection: Vector3,
  earthRadiusKm = MEAN_EARTH_RADIUS_KM,
): boolean {
  const positionMagnitudeSquared =
    eciPositionKm.x ** 2 +
    eciPositionKm.y ** 2 +
    eciPositionKm.z ** 2;
  const sunMagnitude = Math.hypot(
    sunEciUnitDirection.x,
    sunEciUnitDirection.y,
    sunEciUnitDirection.z,
  );
  if (
    !Number.isFinite(positionMagnitudeSquared) ||
    !Number.isFinite(sunMagnitude) ||
    sunMagnitude <= 0
  ) {
    throw new RangeError("ECI position and Sun direction must be finite.");
  }
  if (!Number.isFinite(earthRadiusKm) || earthRadiusKm <= 0) {
    throw new RangeError("Earth radius must be positive.");
  }

  const sunX = sunEciUnitDirection.x / sunMagnitude;
  const sunY = sunEciUnitDirection.y / sunMagnitude;
  const sunZ = sunEciUnitDirection.z / sunMagnitude;
  const axialDistanceKm =
    eciPositionKm.x * sunX +
    eciPositionKm.y * sunY +
    eciPositionKm.z * sunZ;
  if (axialDistanceKm >= 0) {
    return false;
  }

  const perpendicularDistanceSquared =
    positionMagnitudeSquared - axialDistanceKm ** 2;
  return (
    Math.max(0, perpendicularDistanceSquared) <= earthRadiusKm ** 2
  );
}

export function classifyEarthIllumination(
  eciPositionKm: Vector3,
  at: Date,
  earthRadiusKm = MEAN_EARTH_RADIUS_KM,
): IlluminationState {
  return isInEarthUmbra(
    eciPositionKm,
    approximateSunEciUnitDirection(at),
    earthRadiusKm,
  )
    ? "eclipsed"
    : "sunlit";
}

/**
 * Samples one frozen synthetic satellite and merges adjacent samples into
 * approximate sunlight/eclipsed bands. State changes are placed halfway
 * between the two samples that bracket them.
 */
export function generateIlluminationBands(
  satellite: SyntheticSatellite,
  start: Date,
  end: Date,
  options: IlluminationSamplingOptions = {},
): readonly IlluminationBand[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    throw new RangeError("Illumination dates must be valid.");
  }
  if (endMs < startMs) {
    throw new RangeError("Illumination end must not precede start.");
  }

  const stepSeconds = options.stepSeconds ?? 30;
  if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) {
    throw new RangeError("Illumination step must be positive.");
  }
  const maximumSamples = options.maximumSamples ?? 4_096;
  if (
    !Number.isInteger(maximumSamples) ||
    maximumSamples < 1
  ) {
    throw new RangeError(
      "Illumination maximum samples must be a positive integer.",
    );
  }
  const earthRadiusKm =
    options.earthRadiusKm ?? MEAN_EARTH_RADIUS_KM;
  if (!Number.isFinite(earthRadiusKm) || earthRadiusKm <= 0) {
    throw new RangeError("Earth radius must be positive.");
  }

  const stepMs = stepSeconds * 1_000;
  const estimatedSamples =
    endMs === startMs
      ? 1
      : Math.ceil((endMs - startMs) / stepMs) + 1;
  if (estimatedSamples > maximumSamples) {
    throw new RangeError(
      `Illumination sampling would contain ${estimatedSamples} samples; maximum is ${maximumSamples}.`,
    );
  }

  const stateAt = (timestamp: number): IlluminationState => {
    const at = new Date(timestamp);
    const propagated = propagateSatellite(
      satellite,
      at,
      options.preferredMethod ?? "deterministic-kepler",
    );
    return classifyEarthIllumination(
      propagated.eciPositionKm,
      at,
      earthRadiusKm,
    );
  };

  let previousSampleMs = startMs;
  let currentState = stateAt(startMs);
  let bandStartMs = startMs;
  const bands: IlluminationBand[] = [];

  for (
    let timestamp = Math.min(startMs + stepMs, endMs);
    timestamp <= endMs && timestamp > previousSampleMs;
    timestamp = Math.min(timestamp + stepMs, endMs)
  ) {
    const nextState = stateAt(timestamp);
    if (nextState !== currentState) {
      const boundaryMs =
        previousSampleMs + (timestamp - previousSampleMs) / 2;
      bands.push({
        state: currentState,
        start: new Date(bandStartMs),
        end: new Date(boundaryMs),
        durationSeconds: (boundaryMs - bandStartMs) / 1_000,
      });
      currentState = nextState;
      bandStartMs = boundaryMs;
    }
    previousSampleMs = timestamp;
    if (timestamp === endMs) {
      break;
    }
  }

  bands.push({
    state: currentState,
    start: new Date(bandStartMs),
    end: new Date(endMs),
    durationSeconds: (endMs - bandStartMs) / 1_000,
  });
  return bands;
}
