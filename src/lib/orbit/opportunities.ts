import {
  approximateSunElevationDeg,
  greatCircleDistanceKm,
  wrapLongitude,
} from "./geo";
import { generateGroundTrack } from "./groundTrack";
import type {
  AoiGeometry,
  OpportunityFilters,
  OpportunityWindow,
  SyntheticSatellite,
} from "./types";

export const OPPORTUNITY_METHOD_DESCRIPTION =
  "Approximate ground-track intersection using representative swath, off-nadir reach and a deterministic synthetic cloud field.";

export interface AoiSummary {
  readonly center: {
    readonly latitudeDeg: number;
    readonly longitudeDeg: number;
  };
  readonly approximateRadiusKm: number;
}

export interface OpportunityGenerationOptions {
  readonly stepSeconds?: number;
  readonly preferredMethod?:
    | "satellite.js-sgp4"
    | "deterministic-kepler";
  readonly filters?: OpportunityFilters;
}

function circularMeanLongitude(longitudesDeg: readonly number[]): number {
  const sine = longitudesDeg.reduce(
    (sum, value) => sum + Math.sin((value * Math.PI) / 180),
    0,
  );
  const cosine = longitudesDeg.reduce(
    (sum, value) => sum + Math.cos((value * Math.PI) / 180),
    0,
  );
  return wrapLongitude((Math.atan2(sine, cosine) * 180) / Math.PI);
}

export function summarizeAoi(aoi: AoiGeometry): AoiSummary {
  if (aoi.type === "point") {
    return {
      center: {
        latitudeDeg: aoi.latitudeDeg,
        longitudeDeg: wrapLongitude(aoi.longitudeDeg),
      },
      approximateRadiusKm: 0,
    };
  }
  if (aoi.type === "circle") {
    if (!Number.isFinite(aoi.radiusKm) || aoi.radiusKm <= 0) {
      throw new RangeError("AOI circle radius must be positive.");
    }
    return {
      center: {
        latitudeDeg: aoi.center.latitudeDeg,
        longitudeDeg: wrapLongitude(aoi.center.longitudeDeg),
      },
      approximateRadiusKm: aoi.radiusKm,
    };
  }

  const vertices =
    aoi.type === "rectangle"
      ? [
          { latitudeDeg: aoi.southDeg, longitudeDeg: aoi.westDeg },
          { latitudeDeg: aoi.southDeg, longitudeDeg: aoi.eastDeg },
          { latitudeDeg: aoi.northDeg, longitudeDeg: aoi.eastDeg },
          { latitudeDeg: aoi.northDeg, longitudeDeg: aoi.westDeg },
        ]
      : aoi.vertices;
  if (vertices.length < 3 || vertices.length > 24) {
    throw new RangeError(
      "Polygonal AOIs require between 3 and 24 vertices.",
    );
  }
  const center = {
    latitudeDeg:
      vertices.reduce((sum, vertex) => sum + vertex.latitudeDeg, 0) /
      vertices.length,
    longitudeDeg: circularMeanLongitude(
      vertices.map((vertex) => vertex.longitudeDeg),
    ),
  };
  return {
    center,
    approximateRadiusKm: Math.max(
      ...vertices.map((vertex) =>
        greatCircleDistanceKm(center, {
          latitudeDeg: vertex.latitudeDeg,
          longitudeDeg: vertex.longitudeDeg,
        }),
      ),
    ),
  };
}

function syntheticCloudPercent(
  satelliteId: string,
  at: Date,
): number {
  const hourBucket = Math.floor(at.getTime() / 3_600_000);
  let hash = 2_166_136_261;
  const input = `${satelliteId}:${hourBucket}`;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return Math.abs(hash >>> 0) % 101;
}

interface Candidate {
  readonly at: Date;
  readonly overlapPercent: number;
  readonly lookAngleDeg: number;
}

function buildWindow(
  satellite: SyntheticSatellite,
  candidates: readonly Candidate[],
  aoi: AoiSummary,
  rangeStart: Date,
  rangeEnd: Date,
  stepSeconds: number,
): OpportunityWindow {
  const peak = candidates.reduce((best, candidate) =>
    candidate.overlapPercent > best.overlapPercent ? candidate : best,
  );
  const halfStepMs = (stepSeconds * 1_000) / 2;
  const start = new Date(
    Math.max(
      rangeStart.getTime(),
      candidates[0].at.getTime() - halfStepMs,
    ),
  );
  const end = new Date(
    Math.min(
      rangeEnd.getTime(),
      candidates[candidates.length - 1].at.getTime() + halfStepMs,
    ),
  );
  const overlapPercent = Number(peak.overlapPercent.toFixed(1));
  const lookAngleDeg = Number(peak.lookAngleDeg.toFixed(1));
  const sunElevationDeg = Number(
    approximateSunElevationDeg(peak.at, aoi.center).toFixed(1),
  );
  const cloudPercent = syntheticCloudPercent(
    satellite.id,
    peak.at,
  );
  return {
    id: `${satellite.id}:${start.toISOString()}`,
    satelliteId: satellite.id,
    satelliteName: satellite.name,
    constellationId: satellite.constellationId,
    sensorType: satellite.sensorType,
    start,
    peak: new Date(peak.at),
    end,
    durationSeconds: Math.max(
      1,
      Math.round((end.getTime() - start.getTime()) / 1_000),
    ),
    sunElevationDeg,
    lookAngleDeg,
    overlapPercent,
    syntheticCloudPercent: cloudPercent,
    confidence:
      overlapPercent >= 75
        ? "high"
        : overlapPercent >= 40
          ? "medium"
          : "low",
    method: "approximate-ground-track",
  };
}

export function generateOpportunityWindows(
  satellites: readonly SyntheticSatellite[],
  aoiGeometry: AoiGeometry,
  start: Date,
  end: Date,
  options: OpportunityGenerationOptions = {},
): readonly OpportunityWindow[] {
  const stepSeconds = options.stepSeconds ?? 45;
  if (stepSeconds < 5 || stepSeconds > 600) {
    throw new RangeError(
      "Opportunity sample step must be within [5, 600] seconds.",
    );
  }
  if (end.getTime() <= start.getTime()) {
    throw new RangeError("Opportunity range end must follow start.");
  }
  const aoi = summarizeAoi(aoiGeometry);
  const windows: OpportunityWindow[] = [];

  for (const satellite of satellites) {
    const track = generateGroundTrack(satellite, start, end, {
      stepSeconds,
      preferredMethod: options.preferredMethod,
      maximumSamples: 250_000,
    });
    const halfSwathKm = satellite.swathWidthKm / 2;
    const offNadirReachKm =
      Math.tan((satellite.offNadirLimitDeg * Math.PI) / 180) *
      satellite.altitudeKm;
    const maximumDistanceKm =
      aoi.approximateRadiusKm + halfSwathKm + offNadirReachKm;
    let active: Candidate[] = [];

    const flush = () => {
      if (active.length > 0) {
        windows.push(
          buildWindow(
            satellite,
            active,
            aoi,
            start,
            end,
            stepSeconds,
          ),
        );
        active = [];
      }
    };

    for (const point of track) {
      const distanceKm = greatCircleDistanceKm(point, aoi.center);
      const lookAngleDeg =
        (Math.atan2(
          Math.max(
            0,
            distanceKm -
              aoi.approximateRadiusKm -
              halfSwathKm,
          ),
          Math.max(point.altitudeKm, 1),
        ) *
          180) /
        Math.PI;
      if (
        distanceKm <= maximumDistanceKm &&
        lookAngleDeg <= satellite.offNadirLimitDeg + 1e-8
      ) {
        active.push({
          at: point.at,
          lookAngleDeg,
          overlapPercent:
            maximumDistanceKm <= 0
              ? 0
              : Math.max(
                  1,
                  Math.min(
                    100,
                    ((maximumDistanceKm - distanceKm) /
                      Math.max(
                        maximumDistanceKm -
                          aoi.approximateRadiusKm,
                        1,
                      )) *
                      100,
                  ),
                ),
        });
      } else {
        flush();
      }
    }
    flush();
  }

  return filterOpportunityWindows(
    windows.sort(
      (a, b) => a.start.getTime() - b.start.getTime(),
    ),
    options.filters,
  );
}

export function filterOpportunityWindows(
  windows: readonly OpportunityWindow[],
  filters: OpportunityFilters = {},
): readonly OpportunityWindow[] {
  const sensorTypes = filters.sensorTypes
    ? new Set(filters.sensorTypes)
    : undefined;
  return windows.filter(
    (window) =>
      (!sensorTypes || sensorTypes.has(window.sensorType)) &&
      (filters.minimumSunElevationDeg === undefined ||
        window.sunElevationDeg >= filters.minimumSunElevationDeg) &&
      (filters.maximumSyntheticCloudPercent === undefined ||
        window.syntheticCloudPercent <=
          filters.maximumSyntheticCloudPercent) &&
      (filters.minimumOverlapPercent === undefined ||
        window.overlapPercent >= filters.minimumOverlapPercent),
  );
}
