import {
  getSatelliteById,
  syntheticCatalogue,
} from "../data/catalog";
import {
  accumulateTrackCoverage,
  eciToGeodetic,
  generateGroundTrack,
  generateOpportunityWindows,
  propagateCatalogueAt,
} from "../lib/orbit";
import type {
  AoiGeometry,
  CoverageResult,
  OpportunityFilters,
  OpportunityWindow,
  SyntheticSatellite,
} from "../lib/orbit";

type PropagationMethod =
  | "satellite.js-sgp4"
  | "deterministic-kepler";

interface OrbitWorkerRequestBase {
  readonly requestId: string;
}

export interface PropagateWorkerRequest
  extends OrbitWorkerRequestBase {
  readonly type: "propagate";
  readonly atUtc: string;
  readonly satelliteIds?: readonly string[];
  readonly preferredMethod?: PropagationMethod;
}

export interface GroundTrackWorkerRequest
  extends OrbitWorkerRequestBase {
  readonly type: "ground-track";
  readonly satelliteId: string;
  readonly startUtc: string;
  readonly endUtc: string;
  readonly stepSeconds?: number;
  readonly preferredMethod?: PropagationMethod;
}

export interface OpportunitiesWorkerRequest
  extends OrbitWorkerRequestBase {
  readonly type: "opportunities";
  readonly satelliteIds?: readonly string[];
  readonly aoi: AoiGeometry;
  readonly startUtc: string;
  readonly endUtc: string;
  readonly stepSeconds?: number;
  readonly preferredMethod?: PropagationMethod;
  readonly filters?: OpportunityFilters;
}

export interface CoverageWorkerRequest
  extends OrbitWorkerRequestBase {
  readonly type: "coverage";
  readonly satelliteIds: readonly string[];
  readonly startUtc: string;
  readonly endUtc: string;
  readonly stepSeconds?: number;
  readonly cellSizeDeg?: number;
  readonly preferredMethod?: PropagationMethod;
}

export type OrbitWorkerRequest =
  | PropagateWorkerRequest
  | GroundTrackWorkerRequest
  | OpportunitiesWorkerRequest
  | CoverageWorkerRequest;

export interface PropagateWorkerResponse {
  readonly type: "propagated";
  readonly requestId: string;
  readonly atUtc: string;
  readonly satelliteIds: readonly string[];
  /** ECI x/y/z km followed by vx/vy/vz km/s, stride 6. */
  readonly eciStateVectors: Float64Array;
  /** latitude/longitude degrees followed by altitude km, stride 3. */
  readonly geodeticPositions: Float64Array;
}

export interface GroundTrackWorkerResponse {
  readonly type: "ground-track";
  readonly requestId: string;
  readonly satelliteId: string;
  /** UTC milliseconds, latitude deg, longitude deg, altitude km; stride 4. */
  readonly samples: Float64Array;
}

export interface OpportunitiesWorkerResponse {
  readonly type: "opportunities";
  readonly requestId: string;
  readonly windows: readonly OpportunityWindow[];
}

export interface CoverageWorkerResponse {
  readonly type: "coverage";
  readonly requestId: string;
  readonly result: CoverageResult;
}

export interface OrbitWorkerErrorResponse {
  readonly type: "error";
  readonly requestId: string;
  readonly message: string;
}

export type OrbitWorkerResponse =
  | PropagateWorkerResponse
  | GroundTrackWorkerResponse
  | OpportunitiesWorkerResponse
  | CoverageWorkerResponse
  | OrbitWorkerErrorResponse;

function parseDate(value: string, label: string): Date {
  const at = new Date(value);
  if (!Number.isFinite(at.getTime())) {
    throw new RangeError(`${label} must be a valid UTC date.`);
  }
  return at;
}

function selectSatellites(
  satelliteIds: readonly string[] | undefined,
): readonly SyntheticSatellite[] {
  if (!satelliteIds) {
    return syntheticCatalogue;
  }
  const uniqueIds = new Set(satelliteIds);
  const satellites = satelliteIds.map((id) => {
    const satellite = getSatelliteById(id);
    if (!satellite) {
      throw new RangeError(`Unknown synthetic satellite id: ${id}`);
    }
    return satellite;
  });
  if (uniqueIds.size !== satellites.length) {
    throw new RangeError("Satellite id list contains duplicates.");
  }
  return satellites;
}

export function handleOrbitWorkerRequest(
  request: OrbitWorkerRequest,
): OrbitWorkerResponse {
  switch (request.type) {
    case "propagate": {
      const at = parseDate(request.atUtc, "Propagation time");
      const satellites = selectSatellites(request.satelliteIds);
      const eciStateVectors = propagateCatalogueAt(
        satellites,
        at,
        request.preferredMethod,
      );
      const geodeticPositions = new Float64Array(
        satellites.length * 3,
      );
      satellites.forEach((_, index) => {
        const eciOffset = index * 6;
        const point = eciToGeodetic(
          {
            x: eciStateVectors[eciOffset],
            y: eciStateVectors[eciOffset + 1],
            z: eciStateVectors[eciOffset + 2],
          },
          at,
        );
        const geodeticOffset = index * 3;
        geodeticPositions[geodeticOffset] = point.latitudeDeg;
        geodeticPositions[geodeticOffset + 1] =
          point.longitudeDeg;
        geodeticPositions[geodeticOffset + 2] =
          point.altitudeKm;
      });
      return {
        type: "propagated",
        requestId: request.requestId,
        atUtc: at.toISOString(),
        satelliteIds: satellites.map((satellite) => satellite.id),
        eciStateVectors,
        geodeticPositions,
      };
    }
    case "ground-track": {
      const satellite = getSatelliteById(request.satelliteId);
      if (!satellite) {
        throw new RangeError(
          `Unknown synthetic satellite id: ${request.satelliteId}`,
        );
      }
      const track = generateGroundTrack(
        satellite,
        parseDate(request.startUtc, "Ground-track start"),
        parseDate(request.endUtc, "Ground-track end"),
        {
          stepSeconds: request.stepSeconds,
          preferredMethod: request.preferredMethod,
          maximumSamples: 100_000,
        },
      );
      const samples = new Float64Array(track.length * 4);
      track.forEach((point, index) => {
        const offset = index * 4;
        samples[offset] = point.at.getTime();
        samples[offset + 1] = point.latitudeDeg;
        samples[offset + 2] = point.longitudeDeg;
        samples[offset + 3] = point.altitudeKm;
      });
      return {
        type: "ground-track",
        requestId: request.requestId,
        satelliteId: satellite.id,
        samples,
      };
    }
    case "opportunities": {
      const windows = generateOpportunityWindows(
        selectSatellites(request.satelliteIds),
        request.aoi,
        parseDate(request.startUtc, "Opportunity start"),
        parseDate(request.endUtc, "Opportunity end"),
        {
          stepSeconds: request.stepSeconds,
          preferredMethod: request.preferredMethod,
          filters: request.filters,
        },
      );
      return {
        type: "opportunities",
        requestId: request.requestId,
        windows,
      };
    }
    case "coverage": {
      const satellites = selectSatellites(request.satelliteIds);
      const start = parseDate(request.startUtc, "Coverage start");
      const end = parseDate(request.endUtc, "Coverage end");
      const stepSeconds = request.stepSeconds ?? 120;
      const tracks = satellites.map((satellite) =>
        generateGroundTrack(satellite, start, end, {
          stepSeconds,
          preferredMethod: request.preferredMethod,
          maximumSamples: 250_000,
        }),
      );
      const swathWidths = new Map(
        satellites.map((satellite) => [
          satellite.id,
          satellite.swathWidthKm,
        ]),
      );
      return {
        type: "coverage",
        requestId: request.requestId,
        result: accumulateTrackCoverage(tracks, swathWidths, {
          cellSizeDeg: request.cellSizeDeg,
          sampleStepSeconds: stepSeconds,
        }),
      };
    }
  }
}

interface WorkerLikeGlobal {
  postMessage(
    message: OrbitWorkerResponse,
    transfer?: Transferable[],
  ): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<OrbitWorkerRequest>) => void,
  ): void;
}

const isDedicatedWorker =
  typeof WorkerGlobalScope !== "undefined" &&
  globalThis instanceof WorkerGlobalScope;

if (isDedicatedWorker) {
  const scope = globalThis as unknown as WorkerLikeGlobal;
  scope.addEventListener("message", (event) => {
    try {
      const response = handleOrbitWorkerRequest(event.data);
      const transferables: Transferable[] = [];
      if (response.type === "propagated") {
        transferables.push(
          response.eciStateVectors.buffer,
          response.geodeticPositions.buffer,
        );
      } else if (response.type === "ground-track") {
        transferables.push(response.samples.buffer);
      }
      scope.postMessage(response, transferables);
    } catch (error) {
      scope.postMessage({
        type: "error",
        requestId: event.data?.requestId ?? "unknown",
        message:
          error instanceof Error
            ? error.message
            : "Unknown orbit worker failure.",
      });
    }
  });
}
