import { describe, expect, it } from "vitest";

import { syntheticCatalogue } from "../../data/catalog";
import {
  approximateSunEciUnitDirection,
  classifyEarthIllumination,
  generateIlluminationBands,
  isInEarthUmbra,
} from "./illumination";
import type { Vector3 } from "./types";

function scaled(vector: Vector3, scale: number): Vector3 {
  return {
    x: vector.x * scale,
    y: vector.y * scale,
    z: vector.z * scale,
  };
}

function perpendicularUnit(vector: Vector3): Vector3 {
  const candidate =
    Math.abs(vector.z) < 0.9
      ? { x: -vector.y, y: vector.x, z: 0 }
      : { x: 0, y: -vector.z, z: vector.y };
  const magnitude = Math.hypot(
    candidate.x,
    candidate.y,
    candidate.z,
  );
  return scaled(candidate, 1 / magnitude);
}

describe("approximate orbital illumination", () => {
  const at = new Date("2026-03-20T12:00:00.000Z");

  it("returns a deterministic unit Sun direction in ECI", () => {
    const first = approximateSunEciUnitDirection(at);
    const second = approximateSunEciUnitDirection(at);
    expect(first).toEqual(second);
    expect(Math.hypot(first.x, first.y, first.z)).toBeCloseTo(1, 12);
  });

  it("classifies the cylindrical Earth umbra geometrically", () => {
    const sun = approximateSunEciUnitDirection(at);
    const perpendicular = perpendicularUnit(sun);
    const behindEarth = scaled(sun, -7_000);
    const clearOfLimb = {
      x: behindEarth.x + perpendicular.x * 6_500,
      y: behindEarth.y + perpendicular.y * 6_500,
      z: behindEarth.z + perpendicular.z * 6_500,
    };

    expect(isInEarthUmbra(behindEarth, sun)).toBe(true);
    expect(classifyEarthIllumination(behindEarth, at)).toBe(
      "eclipsed",
    );
    expect(
      classifyEarthIllumination(scaled(sun, 7_000), at),
    ).toBe("sunlit");
    expect(isInEarthUmbra(clearOfLimb, sun)).toBe(false);
  });

  it("samples and merges contiguous sunlight and eclipse bands", () => {
    const satellite = syntheticCatalogue[18];
    const start = new Date(satellite.omm.EPOCH);
    const end = new Date(start.getTime() + 3 * 60 * 60_000);
    const bands = generateIlluminationBands(
      satellite,
      start,
      end,
      {
        stepSeconds: 30,
        preferredMethod: "deterministic-kepler",
      },
    );

    expect(new Set(bands.map((band) => band.state))).toEqual(
      new Set(["sunlit", "eclipsed"]),
    );
    expect(bands[0].start).toEqual(start);
    expect(bands[bands.length - 1].end).toEqual(end);
    expect(
      bands.every(
        (band, index) =>
          band.durationSeconds >= 0 &&
          (index === 0 ||
            band.start.getTime() ===
              bands[index - 1].end.getTime()) &&
          (index === 0 ||
            band.state !== bands[index - 1].state),
      ),
    ).toBe(true);
    expect(
      bands.reduce(
        (sum, band) => sum + band.durationSeconds,
        0,
      ),
    ).toBeCloseTo(3 * 60 * 60, 6);
  });

  it("keeps the requested sample count bounded", () => {
    const start = new Date("2026-01-15T12:00:00.000Z");
    const end = new Date(start.getTime() + 10 * 60_000);
    expect(() =>
      generateIlluminationBands(
        syntheticCatalogue[0],
        start,
        end,
        {
          stepSeconds: 10,
          maximumSamples: 20,
        },
      ),
    ).toThrow(/61 samples; maximum is 20/);
  });
});
