import type { Vector3 } from "./orbit/types";
import { ecfToGeodetic, eciToEcf, WGS84_EQUATORIAL_RADIUS_KM, WGS84_POLAR_RADIUS_KM } from "./orbit/geo";

export interface FootprintBoundaryPoint {
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
}

const normalize = (vector: Vector3): Vector3 => {
  const length = Math.hypot(vector.x, vector.y, vector.z);
  return { x: vector.x / length, y: vector.y / length, z: vector.z / length };
};

const cross = (a: Vector3, b: Vector3): Vector3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

const scale = (vector: Vector3, factor: number): Vector3 => ({
  x: vector.x * factor,
  y: vector.y * factor,
  z: vector.z * factor,
});

const add = (...vectors: Vector3[]): Vector3 =>
  vectors.reduce(
    (result, vector) => ({
      x: result.x + vector.x,
      y: result.y + vector.y,
      z: result.z + vector.z,
    }),
    { x: 0, y: 0, z: 0 },
  );

/**
 * Intersects a ray in ECF kilometres with the WGS84 reference ellipsoid.
 * Returns the nearest positive hit or null when the ray points past the limb.
 */
export function intersectRayWithWgs84(originEcfKm: Vector3, directionEcf: Vector3): Vector3 | null {
  const direction = normalize(directionEcf);
  const a2 = WGS84_EQUATORIAL_RADIUS_KM ** 2;
  const b2 = WGS84_POLAR_RADIUS_KM ** 2;
  const quadraticA =
    (direction.x ** 2 + direction.y ** 2) / a2 + direction.z ** 2 / b2;
  const quadraticB =
    2 *
    ((originEcfKm.x * direction.x + originEcfKm.y * direction.y) / a2 +
      (originEcfKm.z * direction.z) / b2);
  const quadraticC =
    (originEcfKm.x ** 2 + originEcfKm.y ** 2) / a2 +
    originEcfKm.z ** 2 / b2 -
    1;
  const discriminant = quadraticB ** 2 - 4 * quadraticA * quadraticC;
  if (discriminant < 0) return null;
  const root = Math.sqrt(discriminant);
  const roots = [
    (-quadraticB - root) / (2 * quadraticA),
    (-quadraticB + root) / (2 * quadraticA),
  ].filter((value) => value > 0);
  if (roots.length === 0) return null;
  const distance = Math.min(...roots);
  return add(originEcfKm, scale(direction, distance));
}

export interface EllipsoidFootprintOptions {
  readonly swathWidthKm: number;
  readonly offNadirDeg: number;
  readonly alongTrackAspect?: number;
  readonly segments?: number;
}

/**
 * Builds a generic, demonstrative sensor cone and intersects its boundary rays
 * with WGS84. It is not a physical model of any named payload.
 */
export function computeEllipsoidFootprint(
  satelliteEciPositionKm: Vector3,
  at: Date,
  options: EllipsoidFootprintOptions,
): readonly FootprintBoundaryPoint[] {
  const origin = eciToEcf(satelliteEciPositionKm, at);
  const geodetic = ecfToGeodetic(origin);
  const radial = normalize(origin);
  const nadir = scale(radial, -1);
  let east = normalize({ x: -radial.y, y: radial.x, z: 0 });
  if (!Number.isFinite(east.x)) east = { x: 0, y: 1, z: 0 };
  const north = normalize(cross(east, radial));
  const offNadir = (options.offNadirDeg * Math.PI) / 180;
  const boresight = normalize(add(scale(nadir, Math.cos(offNadir)), scale(east, Math.sin(offNadir))));
  const crossTrack = normalize(cross(north, boresight));
  const alongTrack = normalize(cross(boresight, crossTrack));
  const halfAngleCross = Math.atan(
    Math.max(0.001, options.swathWidthKm / 2) / Math.max(1, geodetic.altitudeKm),
  );
  const halfAngleAlong = halfAngleCross * (options.alongTrackAspect ?? 1.4);
  const segments = Math.max(12, Math.min(128, options.segments ?? 48));
  const boundary: FootprintBoundaryPoint[] = [];

  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    const direction = normalize(
      add(
        boresight,
        scale(crossTrack, Math.cos(angle) * Math.tan(halfAngleCross)),
        scale(alongTrack, Math.sin(angle) * Math.tan(halfAngleAlong)),
      ),
    );
    const hit = intersectRayWithWgs84(origin, direction);
    if (!hit) continue;
    const point = ecfToGeodetic(hit);
    boundary.push({
      latitudeDeg: point.latitudeDeg,
      longitudeDeg: point.longitudeDeg,
    });
  }

  return boundary;
}
