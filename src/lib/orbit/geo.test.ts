import { describe, expect, it } from "vitest";

import {
  approximateSubsolarPoint,
  approximateSunElevationDeg,
  ecfToEci,
  ecfToGeodetic,
  eciToEcf,
  geodeticToEcf,
  greatCircleDistanceKm,
  shortestLongitudeDelta,
  wrapLongitude,
} from "./geo";

describe("longitude helpers", () => {
  it("normalizes to [-180, 180)", () => {
    expect(wrapLongitude(0)).toBe(0);
    expect(wrapLongitude(180)).toBe(-180);
    expect(wrapLongitude(540)).toBe(-180);
    expect(wrapLongitude(-181)).toBe(179);
    expect(wrapLongitude(721)).toBe(1);
  });

  it("finds the short anti-meridian delta", () => {
    expect(shortestLongitudeDelta(179, -179)).toBe(2);
    expect(shortestLongitudeDelta(-179, 179)).toBe(-2);
  });
});
describe("WGS84 coordinate transforms", () => {
  it("round-trips geodetic and ECF coordinates", () => {
    const original = {
      latitudeDeg: 52.2297,
      longitudeDeg: 21.0122,
      altitudeKm: 0.137,
    };
    const result = ecfToGeodetic(geodeticToEcf(original));
    expect(result.latitudeDeg).toBeCloseTo(
      original.latitudeDeg,
      7,
    );
    expect(result.longitudeDeg).toBeCloseTo(
      original.longitudeDeg,
      7,
    );
    expect(result.altitudeKm).toBeCloseTo(
      original.altitudeKm,
      6,
    );
  });

  it("round-trips ECI and ECF at a fixed time", () => {
    const at = new Date("2026-01-15T12:00:00.000Z");
    const eci = { x: 6_800, y: -900, z: 1_200 };
    const result = ecfToEci(eciToEcf(eci, at), at);
    expect(result.x).toBeCloseTo(eci.x, 9);
    expect(result.y).toBeCloseTo(eci.y, 9);
    expect(result.z).toBeCloseTo(eci.z, 9);
  });

  it("handles poles without numerical singularities", () => {
    const result = ecfToGeodetic({
      x: 0,
      y: 0,
      z: 6_356.752_314_245,
    });
    expect(result.latitudeDeg).toBe(90);
    expect(result.longitudeDeg).toBe(0);
    expect(result.altitudeKm).toBeCloseTo(0, 6);
  });
});

describe("surface and sunlight approximations", () => {
  it("returns a quarter-circumference great-circle distance", () => {
    expect(
      greatCircleDistanceKm(
        { latitudeDeg: 0, longitudeDeg: 0 },
        { latitudeDeg: 0, longitudeDeg: 90 },
      ),
    ).toBeCloseTo(10_007.56, 1);
  });

  it("places the sun at zenith at the computed subsolar point", () => {
    const at = new Date("2026-03-20T14:00:00.000Z");
    const subsolar = approximateSubsolarPoint(at);
    expect(
      approximateSunElevationDeg(at, subsolar),
    ).toBeCloseTo(90, 8);
    expect(Math.abs(subsolar.latitudeDeg)).toBeLessThan(1);
  });
});
