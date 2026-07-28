import { describe, expect, it } from "vitest";

import { handleOrbitWorkerRequest } from "./orbit.worker";

describe("orbit worker pure handler", () => {
  it("returns packed ECI and geodetic positions", () => {
    const response = handleOrbitWorkerRequest({
      type: "propagate",
      requestId: "p-1",
      atUtc: "2026-01-15T12:00:00.000Z",
      satelliteIds: ["iris-07", "crown-polar-01"],
      preferredMethod: "deterministic-kepler",
    });
    expect(response.type).toBe("propagated");
    if (response.type !== "propagated") {
      throw new Error("Unexpected response type.");
    }
    expect(response.satelliteIds).toEqual([
      "iris-07",
      "crown-polar-01",
    ]);
    expect(response.eciStateVectors).toHaveLength(12);
    expect(response.geodeticPositions).toHaveLength(6);
    expect(
      [...response.geodeticPositions].every(Number.isFinite),
    ).toBe(true);
  });

  it("returns packed ground-track samples", () => {
    const response = handleOrbitWorkerRequest({
      type: "ground-track",
      requestId: "g-1",
      satelliteId: "iris-07",
      startUtc: "2026-01-15T12:00:00.000Z",
      endUtc: "2026-01-15T12:02:00.000Z",
      stepSeconds: 30,
      preferredMethod: "deterministic-kepler",
    });
    expect(response.type).toBe("ground-track");
    if (response.type !== "ground-track") {
      throw new Error("Unexpected response type.");
    }
    expect(response.samples).toHaveLength(20);
  });
});
