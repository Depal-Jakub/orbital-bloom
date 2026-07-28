import { describe, expect, it } from "vitest";

import { syntheticCatalogue } from "../../data/catalog";
import { eciToGeodetic } from "./geo";
import {
  filterOpportunityWindows,
  generateOpportunityWindows,
  summarizeAoi,
} from "./opportunities";
import { propagateSatellite } from "./propagation";

describe("synthetic AOI opportunities", () => {
  const satellite = syntheticCatalogue[0];
  const epoch = new Date(satellite.omm.EPOCH);
  const subpoint = eciToGeodetic(
    propagateSatellite(
      satellite,
      epoch,
      "deterministic-kepler",
    ).eciPositionKm,
    epoch,
  );

  it("handles AOIs that straddle the anti-meridian", () => {
    const summary = summarizeAoi({
      type: "rectangle",
      westDeg: 175,
      eastDeg: -175,
      southDeg: -5,
      northDeg: 5,
    });
    expect(Math.abs(summary.center.longitudeDeg)).toBeGreaterThan(179);
    expect(summary.approximateRadiusKm).toBeGreaterThan(700);
    expect(summary.approximateRadiusKm).toBeLessThan(900);
  });

  it("generates deterministic approximate opportunity windows", () => {
    const start = new Date(epoch.getTime() - 10 * 60_000);
    const end = new Date(epoch.getTime() + 10 * 60_000);
    const aoi = {
      type: "circle" as const,
      center: {
        latitudeDeg: subpoint.latitudeDeg,
        longitudeDeg: subpoint.longitudeDeg,
      },
      radiusKm: 20,
    };
    const first = generateOpportunityWindows(
      [satellite],
      aoi,
      start,
      end,
      {
        stepSeconds: 30,
        preferredMethod: "deterministic-kepler",
      },
    );
    const second = generateOpportunityWindows(
      [satellite],
      aoi,
      start,
      end,
      {
        stepSeconds: 30,
        preferredMethod: "deterministic-kepler",
      },
    );
    expect(first.length).toBeGreaterThan(0);
    expect(first).toEqual(second);
    expect(first[0]).toMatchObject({
      satelliteId: "iris-07",
      sensorType: "optical",
      method: "approximate-ground-track",
    });
    expect(first[0].overlapPercent).toBeGreaterThan(0);
  });

  it("applies sunlight, cloud, sensor and overlap filters", () => {
    const windows = [
      {
        id: "a",
        satelliteId: "iris-07",
        satelliteName: "IRIS-07",
        constellationId: "aurora-lens",
        sensorType: "optical" as const,
        start: epoch,
        peak: epoch,
        end: new Date(epoch.getTime() + 60_000),
        durationSeconds: 60,
        sunElevationDeg: 25,
        lookAngleDeg: 8,
        overlapPercent: 81,
        syntheticCloudPercent: 12,
        confidence: "high" as const,
        method: "approximate-ground-track" as const,
      },
    ];
    expect(
      filterOpportunityWindows(windows, {
        sensorTypes: ["optical"],
        minimumSunElevationDeg: 20,
        maximumSyntheticCloudPercent: 20,
        minimumOverlapPercent: 75,
      }),
    ).toHaveLength(1);
    expect(
      filterOpportunityWindows(windows, {
        sensorTypes: ["sar"],
      }),
    ).toHaveLength(0);
  });
});
