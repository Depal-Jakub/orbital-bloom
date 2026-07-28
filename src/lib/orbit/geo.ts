import type { GeodeticPoint, Vector3 } from "./types";

export const WGS84_EQUATORIAL_RADIUS_KM = 6_378.137;
export const WGS84_FLATTENING = 1 / 298.257_223_563;
export const WGS84_POLAR_RADIUS_KM =
  WGS84_EQUATORIAL_RADIUS_KM * (1 - WGS84_FLATTENING);
export const MEAN_EARTH_RADIUS_KM = 6_371.0088;

const WGS84_ECCENTRICITY_SQUARED =
  WGS84_FLATTENING * (2 - WGS84_FLATTENING);

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function wrapLongitude(longitudeDeg: number): number {
  if (!Number.isFinite(longitudeDeg)) {
    throw new RangeError("Longitude must be finite.");
  }
  const wrapped = ((longitudeDeg + 180) % 360 + 360) % 360 - 180;
  return Object.is(wrapped, -0) ? 0 : wrapped;
}

export function shortestLongitudeDelta(fromDeg: number, toDeg: number): number {
  return wrapLongitude(toDeg - fromDeg);
}

export function julianDate(at: Date): number {
  if (!Number.isFinite(at.getTime())) {
    throw new RangeError("Date must be valid.");
  }
  return at.getTime() / 86_400_000 + 2_440_587.5;
}

/**
 * Greenwich mean sidereal time using the IAU-compatible low-order expression.
 * Accuracy is ample for this theatre's illustrative ground tracks.
 */
export function greenwichMeanSiderealTimeRadians(at: Date): number {
  const jd = julianDate(at);
  const centuries = (jd - 2_451_545) / 36_525;
  const gmstDeg =
    280.460_618_37 +
    360.985_647_366_29 * (jd - 2_451_545) +
    0.000_387_933 * centuries ** 2 -
    centuries ** 3 / 38_710_000;
  return degreesToRadians(((gmstDeg % 360) + 360) % 360);
}

export function eciToEcf(
  eciPositionKm: Vector3,
  atOrGmst: Date | number,
): Vector3 {
  const gmst =
    atOrGmst instanceof Date
      ? greenwichMeanSiderealTimeRadians(atOrGmst)
      : atOrGmst;
  const cosine = Math.cos(gmst);
  const sine = Math.sin(gmst);
  return {
    x: eciPositionKm.x * cosine + eciPositionKm.y * sine,
    y: -eciPositionKm.x * sine + eciPositionKm.y * cosine,
    z: eciPositionKm.z,
  };
}

export function ecfToEci(
  ecfPositionKm: Vector3,
  atOrGmst: Date | number,
): Vector3 {
  const gmst =
    atOrGmst instanceof Date
      ? greenwichMeanSiderealTimeRadians(atOrGmst)
      : atOrGmst;
  const cosine = Math.cos(gmst);
  const sine = Math.sin(gmst);
  return {
    x: ecfPositionKm.x * cosine - ecfPositionKm.y * sine,
    y: ecfPositionKm.x * sine + ecfPositionKm.y * cosine,
    z: ecfPositionKm.z,
  };
}

export function geodeticToEcf(point: GeodeticPoint): Vector3 {
  if (
    !Number.isFinite(point.latitudeDeg) ||
    point.latitudeDeg < -90 ||
    point.latitudeDeg > 90
  ) {
    throw new RangeError("Latitude must be within [-90, 90].");
  }
  const latitude = degreesToRadians(point.latitudeDeg);
  const longitude = degreesToRadians(wrapLongitude(point.longitudeDeg));
  const sinLatitude = Math.sin(latitude);
  const primeVerticalRadius =
    WGS84_EQUATORIAL_RADIUS_KM /
    Math.sqrt(1 - WGS84_ECCENTRICITY_SQUARED * sinLatitude ** 2);
  const radial = primeVerticalRadius + point.altitudeKm;

  return {
    x: radial * Math.cos(latitude) * Math.cos(longitude),
    y: radial * Math.cos(latitude) * Math.sin(longitude),
    z:
      (primeVerticalRadius * (1 - WGS84_ECCENTRICITY_SQUARED) +
        point.altitudeKm) *
      sinLatitude,
  };
}

export function ecfToGeodetic(ecfPositionKm: Vector3): GeodeticPoint {
  const { x, y, z } = ecfPositionKm;
  if (![x, y, z].every(Number.isFinite)) {
    throw new RangeError("ECF coordinates must be finite.");
  }

  const horizontalRadius = Math.hypot(x, y);
  const longitude = Math.atan2(y, x);
  if (horizontalRadius < 1e-12) {
    return {
      latitudeDeg: z >= 0 ? 90 : -90,
      longitudeDeg: 0,
      altitudeKm: Math.abs(z) - WGS84_POLAR_RADIUS_KM,
    };
  }

  const secondEccentricitySquared =
    (WGS84_EQUATORIAL_RADIUS_KM ** 2 - WGS84_POLAR_RADIUS_KM ** 2) /
    WGS84_POLAR_RADIUS_KM ** 2;
  const auxiliaryLatitude = Math.atan2(
    z * WGS84_EQUATORIAL_RADIUS_KM,
    horizontalRadius * WGS84_POLAR_RADIUS_KM,
  );
  const sinAuxiliary = Math.sin(auxiliaryLatitude);
  const cosAuxiliary = Math.cos(auxiliaryLatitude);
  const latitude = Math.atan2(
    z +
      secondEccentricitySquared *
        WGS84_POLAR_RADIUS_KM *
        sinAuxiliary ** 3,
    horizontalRadius -
      WGS84_ECCENTRICITY_SQUARED *
        WGS84_EQUATORIAL_RADIUS_KM *
        cosAuxiliary ** 3,
  );
  const sinLatitude = Math.sin(latitude);
  const primeVerticalRadius =
    WGS84_EQUATORIAL_RADIUS_KM /
    Math.sqrt(1 - WGS84_ECCENTRICITY_SQUARED * sinLatitude ** 2);
  const altitudeKm =
    horizontalRadius / Math.max(Math.cos(latitude), 1e-12) -
    primeVerticalRadius;

  return {
    latitudeDeg: radiansToDegrees(latitude),
    longitudeDeg: wrapLongitude(radiansToDegrees(longitude)),
    altitudeKm,
  };
}

export function eciToGeodetic(
  eciPositionKm: Vector3,
  at: Date,
): GeodeticPoint {
  return ecfToGeodetic(eciToEcf(eciPositionKm, at));
}

export function greatCircleDistanceKm(
  a: Pick<GeodeticPoint, "latitudeDeg" | "longitudeDeg">,
  b: Pick<GeodeticPoint, "latitudeDeg" | "longitudeDeg">,
): number {
  const latitudeA = degreesToRadians(a.latitudeDeg);
  const latitudeB = degreesToRadians(b.latitudeDeg);
  const deltaLatitude = latitudeB - latitudeA;
  const deltaLongitude = degreesToRadians(
    shortestLongitudeDelta(a.longitudeDeg, b.longitudeDeg),
  );
  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(latitudeA) *
      Math.cos(latitudeB) *
      Math.sin(deltaLongitude / 2) ** 2;
  return (
    2 *
    MEAN_EARTH_RADIUS_KM *
    Math.asin(Math.min(1, Math.sqrt(haversine)))
  );
}

export function initialBearingDeg(
  a: Pick<GeodeticPoint, "latitudeDeg" | "longitudeDeg">,
  b: Pick<GeodeticPoint, "latitudeDeg" | "longitudeDeg">,
): number {
  const latitudeA = degreesToRadians(a.latitudeDeg);
  const latitudeB = degreesToRadians(b.latitudeDeg);
  const deltaLongitude = degreesToRadians(
    shortestLongitudeDelta(a.longitudeDeg, b.longitudeDeg),
  );
  const y = Math.sin(deltaLongitude) * Math.cos(latitudeB);
  const x =
    Math.cos(latitudeA) * Math.sin(latitudeB) -
    Math.sin(latitudeA) *
      Math.cos(latitudeB) *
      Math.cos(deltaLongitude);
  return ((radiansToDegrees(Math.atan2(y, x)) % 360) + 360) % 360;
}

export interface SubsolarPoint {
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
}

/**
 * Low-order solar ephemeris (Meeus/NOAA style). It is deterministic and is
 * intentionally labelled approximate in the UI-facing method strings.
 */
export function approximateSubsolarPoint(at: Date): SubsolarPoint {
  const daysSinceJ2000 = julianDate(at) - 2_451_545;
  const meanLongitudeDeg = (280.46 + 0.985_647_4 * daysSinceJ2000) % 360;
  const meanAnomaly = degreesToRadians(
    (357.528 + 0.985_600_3 * daysSinceJ2000) % 360,
  );
  const eclipticLongitude = degreesToRadians(
    meanLongitudeDeg +
      1.915 * Math.sin(meanAnomaly) +
      0.02 * Math.sin(2 * meanAnomaly),
  );
  const obliquity = degreesToRadians(23.439 - 0.000_000_4 * daysSinceJ2000);
  const rightAscension = Math.atan2(
    Math.cos(obliquity) * Math.sin(eclipticLongitude),
    Math.cos(eclipticLongitude),
  );
  const declination = Math.asin(
    Math.sin(obliquity) * Math.sin(eclipticLongitude),
  );
  return {
    latitudeDeg: radiansToDegrees(declination),
    longitudeDeg: wrapLongitude(
      radiansToDegrees(
        rightAscension - greenwichMeanSiderealTimeRadians(at),
      ),
    ),
  };
}

export function approximateSunElevationDeg(
  at: Date,
  point: Pick<GeodeticPoint, "latitudeDeg" | "longitudeDeg">,
): number {
  const subsolar = approximateSubsolarPoint(at);
  const latitude = degreesToRadians(point.latitudeDeg);
  const subsolarLatitude = degreesToRadians(subsolar.latitudeDeg);
  const longitudeDelta = degreesToRadians(
    shortestLongitudeDelta(point.longitudeDeg, subsolar.longitudeDeg),
  );
  return radiansToDegrees(
    Math.asin(
      Math.sin(latitude) * Math.sin(subsolarLatitude) +
        Math.cos(latitude) *
          Math.cos(subsolarLatitude) *
          Math.cos(longitudeDelta),
    ),
  );
}
