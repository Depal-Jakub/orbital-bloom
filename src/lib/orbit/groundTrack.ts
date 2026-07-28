import {
  eciToGeodetic,
  shortestLongitudeDelta,
  wrapLongitude,
} from "./geo";
import { propagateSatellite } from "./propagation";
import type {
  GroundTrackPoint,
  SyntheticSatellite,
} from "./types";

export interface GroundTrackOptions {
  readonly stepSeconds?: number;
  readonly preferredMethod?:
    | "satellite.js-sgp4"
    | "deterministic-kepler";
  readonly maximumSamples?: number;
}

export function generateGroundTrack(
  satellite: SyntheticSatellite,
  start: Date,
  end: Date,
  options: GroundTrackOptions = {},
): readonly GroundTrackPoint[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    throw new RangeError("Ground-track dates must be valid.");
  }
  if (endMs < startMs) {
    throw new RangeError("Ground-track end must not precede start.");
  }
  const stepSeconds = options.stepSeconds ?? 30;
  if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) {
    throw new RangeError("Ground-track step must be positive.");
  }
  const estimatedSamples =
    Math.ceil((endMs - startMs) / (stepSeconds * 1_000)) + 1;
  const maximumSamples = options.maximumSamples ?? 20_000;
  if (estimatedSamples > maximumSamples) {
    throw new RangeError(
      `Ground track would contain ${estimatedSamples} samples; maximum is ${maximumSamples}.`,
    );
  }

  const samples: GroundTrackPoint[] = [];
  const stepMs = stepSeconds * 1_000;
  for (let timestamp = startMs; timestamp <= endMs; timestamp += stepMs) {
    const at = new Date(timestamp);
    const state = propagateSatellite(
      satellite,
      at,
      options.preferredMethod,
    );
    samples.push({
      ...eciToGeodetic(state.eciPositionKm, at),
      at,
      satelliteId: satellite.id,
    });
  }
  if (
    samples.length > 0 &&
    samples[samples.length - 1].at.getTime() !== endMs
  ) {
    const at = new Date(endMs);
    const state = propagateSatellite(
      satellite,
      at,
      options.preferredMethod,
    );
    samples.push({
      ...eciToGeodetic(state.eciPositionKm, at),
      at,
      satelliteId: satellite.id,
    });
  }
  return samples;
}

export function interpolateGroundTrack(
  samples: readonly GroundTrackPoint[],
  at: Date,
): GroundTrackPoint | undefined {
  if (samples.length === 0) {
    return undefined;
  }
  const timestamp = at.getTime();
  if (!Number.isFinite(timestamp)) {
    throw new RangeError("Interpolation date must be valid.");
  }
  if (
    timestamp < samples[0].at.getTime() ||
    timestamp > samples[samples.length - 1].at.getTime()
  ) {
    return undefined;
  }

  let low = 0;
  let high = samples.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const middleTimestamp = samples[middle].at.getTime();
    if (middleTimestamp === timestamp) {
      return {
        ...samples[middle],
        at: new Date(timestamp),
      };
    }
    if (middleTimestamp < timestamp) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  const before = samples[Math.max(0, high)];
  const after = samples[Math.min(samples.length - 1, low)];
  const durationMs = after.at.getTime() - before.at.getTime();
  if (durationMs <= 0) {
    throw new RangeError(
      "Ground-track samples must be strictly time-ordered.",
    );
  }
  const fraction =
    (timestamp - before.at.getTime()) / durationMs;
  const longitudeDelta = shortestLongitudeDelta(
    before.longitudeDeg,
    after.longitudeDeg,
  );
  return {
    at: new Date(timestamp),
    latitudeDeg:
      before.latitudeDeg +
      (after.latitudeDeg - before.latitudeDeg) * fraction,
    longitudeDeg: wrapLongitude(
      before.longitudeDeg + longitudeDelta * fraction,
    ),
    altitudeKm:
      before.altitudeKm +
      (after.altitudeKm - before.altitudeKm) * fraction,
    satelliteId: before.satelliteId ?? after.satelliteId,
  };
}

/**
 * Splits line strips at the date line so renderers do not draw a chord across
 * the map. Samples themselves are not altered.
 */
export function splitGroundTrackAtAntimeridian(
  samples: readonly GroundTrackPoint[],
): readonly (readonly GroundTrackPoint[])[] {
  if (samples.length === 0) {
    return [];
  }
  const segments: GroundTrackPoint[][] = [[samples[0]]];
  for (let index = 1; index < samples.length; index += 1) {
    const previous = samples[index - 1];
    const current = samples[index];
    if (
      Math.abs(current.longitudeDeg - previous.longitudeDeg) > 180
    ) {
      segments.push([]);
    }
    segments[segments.length - 1].push(current);
  }
  return segments.filter((segment) => segment.length > 0);
}

export function flightDirectionAt(
  samples: readonly GroundTrackPoint[],
  index: number,
): "ascending" | "descending" | "stationary" {
  if (samples.length < 2 || index < 0 || index >= samples.length) {
    return "stationary";
  }
  const before = samples[Math.max(0, index - 1)];
  const after = samples[Math.min(samples.length - 1, index + 1)];
  const deltaLatitude = after.latitudeDeg - before.latitudeDeg;
  if (Math.abs(deltaLatitude) < 1e-8) {
    return "stationary";
  }
  return deltaLatitude > 0 ? "ascending" : "descending";
}

export interface EquatorCrossing {
  readonly at: Date;
  readonly longitudeDeg: number;
  readonly direction: "ascending" | "descending";
}

export function findNextEquatorCrossing(
  samples: readonly GroundTrackPoint[],
  after: Date,
): EquatorCrossing | undefined {
  for (let index = 1; index < samples.length; index += 1) {
    const previous = samples[index - 1];
    const current = samples[index];
    if (current.at.getTime() <= after.getTime()) {
      continue;
    }
    const crosses =
      (previous.latitudeDeg <= 0 && current.latitudeDeg > 0) ||
      (previous.latitudeDeg >= 0 && current.latitudeDeg < 0);
    if (!crosses) {
      continue;
    }
    const fraction =
      Math.abs(previous.latitudeDeg) /
      (Math.abs(previous.latitudeDeg) +
        Math.abs(current.latitudeDeg));
    const at = new Date(
      previous.at.getTime() +
        (current.at.getTime() - previous.at.getTime()) * fraction,
    );
    if (at.getTime() <= after.getTime()) {
      continue;
    }
    return {
      at,
      longitudeDeg: wrapLongitude(
        previous.longitudeDeg +
          shortestLongitudeDelta(
            previous.longitudeDeg,
            current.longitudeDeg,
          ) *
            fraction,
      ),
      direction:
        current.latitudeDeg > previous.latitudeDeg
          ? "ascending"
          : "descending",
    };
  }
  return undefined;
}
