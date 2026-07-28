import {
  greatCircleDistanceKm,
  wrapLongitude,
} from "./geo";
import type {
  CoverageDifferenceCell,
  CoverageResult,
  GroundTrackPoint,
} from "./types";

export interface CoverageObservation {
  readonly at: Date;
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
  readonly footprintRadiusKm?: number;
}

export interface CoverageOptions {
  readonly cellSizeDeg?: number;
  readonly sampleStepSeconds?: number;
}

interface MutableCoverageCell {
  id: string;
  latitudeDeg: number;
  longitudeDeg: number;
  visits: number;
  visitTimes: number[];
}

export interface HexCellLocation {
  readonly id: string;
  readonly row: number;
  readonly column: number;
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
}

export function pointToHexCell(
  latitudeDeg: number,
  longitudeDeg: number,
  cellSizeDeg = 4,
): HexCellLocation {
  if (
    !Number.isFinite(latitudeDeg) ||
    latitudeDeg < -90 ||
    latitudeDeg > 90
  ) {
    throw new RangeError("Latitude must be within [-90, 90].");
  }
  if (
    !Number.isFinite(cellSizeDeg) ||
    cellSizeDeg < 0.25 ||
    cellSizeDeg > 30
  ) {
    throw new RangeError(
      "Coverage cell size must be within [0.25, 30] degrees.",
    );
  }
  const rowHeightDeg = cellSizeDeg * Math.sqrt(3) / 2;
  const row = Math.min(
    Math.ceil(180 / rowHeightDeg) - 1,
    Math.max(0, Math.floor((latitudeDeg + 90) / rowHeightDeg)),
  );
  const columnCount = Math.max(1, Math.ceil(360 / cellSizeDeg));
  const rowOffset = row % 2 === 0 ? 0 : 0.5;
  const rawColumn = Math.floor(
    (wrapLongitude(longitudeDeg) + 180) / cellSizeDeg -
      rowOffset,
  );
  const column =
    ((rawColumn % columnCount) + columnCount) % columnCount;
  const centerLatitudeDeg = Math.min(
    90,
    -90 + (row + 0.5) * rowHeightDeg,
  );
  const centerLongitudeDeg = wrapLongitude(
    -180 + (column + rowOffset + 0.5) * cellSizeDeg,
  );
  return {
    id: `${row.toString(36)}.${column.toString(36)}`,
    row,
    column,
    latitudeDeg: centerLatitudeDeg,
    longitudeDeg: centerLongitudeDeg,
  };
}

function destinationPoint(
  latitudeDeg: number,
  longitudeDeg: number,
  distanceKm: number,
  bearingRadians: number,
): { latitudeDeg: number; longitudeDeg: number } {
  const angularDistance = distanceKm / 6_371.0088;
  const latitude = (latitudeDeg * Math.PI) / 180;
  const longitude = (longitudeDeg * Math.PI) / 180;
  const destinationLatitude = Math.asin(
    Math.sin(latitude) * Math.cos(angularDistance) +
      Math.cos(latitude) *
        Math.sin(angularDistance) *
        Math.cos(bearingRadians),
  );
  const destinationLongitude =
    longitude +
    Math.atan2(
      Math.sin(bearingRadians) *
        Math.sin(angularDistance) *
        Math.cos(latitude),
      Math.cos(angularDistance) -
        Math.sin(latitude) * Math.sin(destinationLatitude),
    );
  return {
    latitudeDeg: (destinationLatitude * 180) / Math.PI,
    longitudeDeg: wrapLongitude(
      (destinationLongitude * 180) / Math.PI,
    ),
  };
}

function cellsForObservation(
  observation: CoverageObservation,
  cellSizeDeg: number,
): readonly HexCellLocation[] {
  const cells = new Map<string, HexCellLocation>();
  const add = (latitudeDeg: number, longitudeDeg: number) => {
    const cell = pointToHexCell(
      latitudeDeg,
      longitudeDeg,
      cellSizeDeg,
    );
    cells.set(cell.id, cell);
  };
  add(observation.latitudeDeg, observation.longitudeDeg);
  const radiusKm = Math.max(0, observation.footprintRadiusKm ?? 0);
  if (radiusKm === 0) {
    return [...cells.values()];
  }

  const nominalCellKm = Math.max(15, cellSizeDeg * 95);
  const ringCount = Math.min(
    32,
    Math.max(1, Math.ceil(radiusKm / nominalCellKm)),
  );
  for (let ring = 1; ring <= ringCount; ring += 1) {
    const distanceKm = (radiusKm * ring) / ringCount;
    const pointCount = Math.min(
      180,
      Math.max(
        6,
        Math.ceil((2 * Math.PI * distanceKm) / nominalCellKm),
      ),
    );
    for (let point = 0; point < pointCount; point += 1) {
      const destination = destinationPoint(
        observation.latitudeDeg,
        observation.longitudeDeg,
        distanceKm,
        (point / pointCount) * Math.PI * 2,
      );
      add(destination.latitudeDeg, destination.longitudeDeg);
    }
  }
  return [...cells.values()];
}

export function accumulateCoverage(
  observations: readonly CoverageObservation[],
  options: CoverageOptions = {},
): CoverageResult {
  const cellSizeDeg = options.cellSizeDeg ?? 4;
  const sampleStepSeconds = options.sampleStepSeconds ?? 60;
  const cells = new Map<string, MutableCoverageCell>();

  for (const observation of observations) {
    if (!Number.isFinite(observation.at.getTime())) {
      throw new RangeError("Coverage observation date must be valid.");
    }
    for (const location of cellsForObservation(
      observation,
      cellSizeDeg,
    )) {
      let cell = cells.get(location.id);
      if (!cell) {
        cell = {
          ...location,
          visits: 0,
          visitTimes: [],
        };
        cells.set(location.id, cell);
      }
      cell.visits += 1;
      cell.visitTimes.push(observation.at.getTime());
    }
  }

  return {
    cellSizeDeg,
    sampleStepSeconds,
    intensityMeaning: "observation-count",
    cells: [...cells.values()]
      .map((cell) => {
        const sortedTimes = [...cell.visitTimes].sort(
          (a, b) => a - b,
        );
        const uniqueTimes = sortedTimes.filter(
          (time, index) =>
            index === 0 || time !== sortedTimes[index - 1],
        );
        const revisitIntervals = uniqueTimes
          .slice(1)
          .map(
            (time, index) =>
              (time - uniqueTimes[index]) / 60_000,
          );
        return {
          id: cell.id,
          latitudeDeg: cell.latitudeDeg,
          longitudeDeg: cell.longitudeDeg,
          visits: cell.visits,
          ...(uniqueTimes.length === 0
            ? {}
            : { firstVisit: new Date(uniqueTimes[0]) }),
          ...(uniqueTimes.length === 0
            ? {}
            : {
                lastVisit: new Date(
                  uniqueTimes[uniqueTimes.length - 1],
                ),
              }),
          ...(revisitIntervals.length === 0
            ? {}
            : {
                approximateRevisitMinutes:
                  revisitIntervals.reduce(
                    (sum, value) => sum + value,
                    0,
                  ) / revisitIntervals.length,
              }),
        };
      })
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
}

export function accumulateTrackCoverage(
  tracks: readonly (readonly GroundTrackPoint[])[],
  swathWidthBySatelliteId: ReadonlyMap<string, number>,
  options: CoverageOptions = {},
): CoverageResult {
  const observations: CoverageObservation[] = [];
  for (const track of tracks) {
    for (const point of track) {
      observations.push({
        at: point.at,
        latitudeDeg: point.latitudeDeg,
        longitudeDeg: point.longitudeDeg,
        footprintRadiusKm:
          (point.satelliteId
            ? (swathWidthBySatelliteId.get(point.satelliteId) ??
                0) / 2
            : undefined) ?? 0,
      });
    }
  }
  return accumulateCoverage(observations, options);
}

export function compareCoverage(
  coverageA: CoverageResult,
  coverageB: CoverageResult,
): readonly CoverageDifferenceCell[] {
  if (coverageA.cellSizeDeg !== coverageB.cellSizeDeg) {
    throw new RangeError(
      "Coverage grids must use the same cell size for comparison.",
    );
  }
  const cellsA = new Map(
    coverageA.cells.map((cell) => [cell.id, cell]),
  );
  const cellsB = new Map(
    coverageB.cells.map((cell) => [cell.id, cell]),
  );
  const ids = new Set([...cellsA.keys(), ...cellsB.keys()]);
  return [...ids]
    .map((id) => {
      const cellA = cellsA.get(id);
      const cellB = cellsB.get(id);
      const reference = cellA ?? cellB;
      if (!reference) {
        throw new Error("Coverage comparison invariant failed.");
      }
      return {
        id,
        latitudeDeg: reference.latitudeDeg,
        longitudeDeg: reference.longitudeDeg,
        visitsA: cellA?.visits ?? 0,
        visitsB: cellB?.visits ?? 0,
        difference:
          (cellA?.visits ?? 0) - (cellB?.visits ?? 0),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function observationCoversPoint(
  observation: CoverageObservation,
  point: { latitudeDeg: number; longitudeDeg: number },
): boolean {
  return (
    greatCircleDistanceKm(observation, point) <=
    (observation.footprintRadiusKm ?? 0)
  );
}
