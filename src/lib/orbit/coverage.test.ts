import { describe, expect, it } from "vitest";

import {
  accumulateCoverage,
  compareCoverage,
  pointToHexCell,
} from "./coverage";

describe("coverage hex accumulation", () => {
  it("wraps longitudes into stable hex ids", () => {
    expect(pointToHexCell(0, 181, 5).id).toBe(
      pointToHexCell(0, -179, 5).id,
    );
  });

  it("accumulates observation count and revisit interval", () => {
    const first = new Date("2026-01-15T12:00:00.000Z");
    const result = accumulateCoverage(
      [
        {
          at: first,
          latitudeDeg: 0,
          longitudeDeg: 0,
        },
        {
          at: new Date(first.getTime() + 30 * 60_000),
          latitudeDeg: 0,
          longitudeDeg: 0,
        },
      ],
      { cellSizeDeg: 5, sampleStepSeconds: 60 },
    );
    expect(result.intensityMeaning).toBe("observation-count");
    expect(result.cells).toHaveLength(1);
    expect(result.cells[0].visits).toBe(2);
    expect(result.cells[0].approximateRevisitMinutes).toBe(30);
  });

  it("returns a signed A-minus-B comparison", () => {
    const at = new Date("2026-01-15T12:00:00.000Z");
    const a = accumulateCoverage(
      [
        { at, latitudeDeg: 0, longitudeDeg: 0 },
        {
          at: new Date(at.getTime() + 60_000),
          latitudeDeg: 0,
          longitudeDeg: 0,
        },
      ],
      { cellSizeDeg: 5 },
    );
    const b = accumulateCoverage(
      [{ at, latitudeDeg: 0, longitudeDeg: 0 }],
      { cellSizeDeg: 5 },
    );
    expect(compareCoverage(a, b)[0]).toMatchObject({
      visitsA: 2,
      visitsB: 1,
      difference: 1,
    });
  });
});
