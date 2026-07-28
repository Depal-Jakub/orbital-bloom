import { describe, expect, it } from "vitest";

import { syntheticCatalogue } from "../../data/catalog";
import {
  findNextEquatorCrossing,
  generateGroundTrack,
  interpolateGroundTrack,
  splitGroundTrackAtAntimeridian,
} from "./groundTrack";
import type { GroundTrackPoint } from "./types";

function point(
  seconds: number,
  latitudeDeg: number,
  longitudeDeg: number,
): GroundTrackPoint {
  return {
    at: new Date(seconds * 1_000),
    latitudeDeg,
    longitudeDeg,
    altitudeKm: 500,
  };
}

describe("ground-track sampling and interpolation", () => {
  it("samples the inclusive requested interval deterministically", () => {
    const start = new Date("2026-01-15T12:00:00.000Z");
    const end = new Date(start.getTime() + 120_000);
    const samples = generateGroundTrack(
      syntheticCatalogue[0],
      start,
      end,
      {
        stepSeconds: 30,
        preferredMethod: "deterministic-kepler",
      },
    );
    expect(samples).toHaveLength(5);
    expect(samples[0].at).toEqual(start);
    expect(samples[4].at).toEqual(end);
    expect(
      samples.every(
        (sample) =>
          sample.longitudeDeg >= -180 &&
          sample.longitudeDeg < 180,
      ),
    ).toBe(true);
  });

  it("interpolates over the anti-meridian along the short path", () => {
    const samples = [point(0, 10, 179), point(10, 20, -179)];
    const interpolated = interpolateGroundTrack(
      samples,
      new Date(5_000),
    );
    expect(interpolated?.latitudeDeg).toBe(15);
    expect(interpolated?.longitudeDeg).toBe(-180);
    expect(splitGroundTrackAtAntimeridian(samples)).toHaveLength(2);
  });

  it("interpolates an equator crossing and its direction", () => {
    const samples = [point(0, -2, 10), point(10, 3, 20)];
    const crossing = findNextEquatorCrossing(
      samples,
      new Date(-1),
    );
    expect(crossing?.at.getTime()).toBe(4_000);
    expect(crossing?.longitudeDeg).toBe(14);
    expect(crossing?.direction).toBe("ascending");
    expect(
      findNextEquatorCrossing(samples, new Date(5_000)),
    ).toBeUndefined();
  });
});
