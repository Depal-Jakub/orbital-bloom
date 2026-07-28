import { Vector3 as ThreeVector3 } from "three";
import type { Vector3 } from "../lib/orbit";

export const EARTH_RADIUS = 2.62;
export const EARTH_RADIUS_KM = 6_378.137;

export const latLonToVector3 = (
  latitudeDeg: number,
  longitudeDeg: number,
  radius = EARTH_RADIUS,
) => {
  const latitude = (latitudeDeg * Math.PI) / 180;
  const longitude = (longitudeDeg * Math.PI) / 180;
  const cosLatitude = Math.cos(latitude);
  return new ThreeVector3(
    radius * cosLatitude * Math.cos(longitude),
    radius * Math.sin(latitude),
    -radius * cosLatitude * Math.sin(longitude),
  );
};

export const vector3ToLatLon = (point: ThreeVector3) => {
  const normalized = point.clone().normalize();
  return {
    latitudeDeg: (Math.asin(normalized.y) * 180) / Math.PI,
    longitudeDeg: (Math.atan2(-normalized.z, normalized.x) * 180) / Math.PI,
  };
};

export const eciToThreeDirection = (position: Vector3) =>
  new ThreeVector3(position.x, position.z, -position.y).normalize();

export const visualOrbitRadius = (positionKm: Vector3) => {
  const distance = Math.sqrt(
    positionKm.x * positionKm.x +
      positionKm.y * positionKm.y +
      positionKm.z * positionKm.z,
  );
  const altitudeKm = Math.max(120, distance - EARTH_RADIUS_KM);
  const compressedAltitude = 0.34 + Math.log10(1 + altitudeKm / 180) * 0.36;
  return EARTH_RADIUS + Math.min(2.05, compressedAltitude);
};

export const eciToVisualPosition = (position: Vector3) =>
  eciToThreeDirection(position).multiplyScalar(visualOrbitRadius(position));

export const seededRandom = (seed: number) => {
  let value = seed >>> 0;
  return () => {
    value = (value * 1_664_525 + 1_013_904_223) >>> 0;
    return value / 4_294_967_296;
  };
};
