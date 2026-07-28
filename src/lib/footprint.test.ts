import { describe, expect, it } from "vitest";
import { computeEllipsoidFootprint, intersectRayWithWgs84 } from "./footprint";
import { WGS84_EQUATORIAL_RADIUS_KM } from "./orbit/geo";

describe("WGS84 footprint intersection", () => {
  it("intersects a nadir ray with the reference ellipsoid", () => {
    const hit = intersectRayWithWgs84(
      { x: WGS84_EQUATORIAL_RADIUS_KM + 500, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
    );
    expect(hit).not.toBeNull();
    expect(hit!.x).toBeCloseTo(WGS84_EQUATORIAL_RADIUS_KM, 5);
  });

  it("returns an ordered closed-cone boundary on Earth", () => {
    const boundary = computeEllipsoidFootprint(
      { x: WGS84_EQUATORIAL_RADIUS_KM + 520, y: 0, z: 0 },
      new Date("2026-07-28T18:42:16Z"),
      { swathWidthKm: 320, offNadirDeg: 10, segments: 32 },
    );
    expect(boundary).toHaveLength(32);
    expect(boundary.every((point) => Math.abs(point.latitudeDeg) <= 90)).toBe(true);
  });
});
