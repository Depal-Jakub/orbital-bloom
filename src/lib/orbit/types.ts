export type SensorType =
  | "optical"
  | "sar"
  | "thermal"
  | "hyperspectral"
  | "weather"
  | "ocean"
  | "communications";

export type OrbitClass =
  | "sun-synchronous"
  | "polar"
  | "mid-inclination"
  | "equatorial"
  | "highly-elliptical"
  | "geostationary";

export type SatelliteStatus = "nominal" | "commissioning" | "standby";

export type CatalogueColorKey =
  | "aurora-cyan"
  | "ultraviolet"
  | "solar-amber"
  | "moon-white"
  | "critical-red"
  | "orbit-gray";

/**
 * The subset of the CCSDS OMM schema required by satellite.js. Every value is
 * frozen demo data; these records do not describe real spacecraft.
 */
export interface OmmElements {
  readonly OBJECT_NAME: string;
  readonly OBJECT_ID: string;
  readonly EPOCH: string;
  readonly MEAN_MOTION: string;
  readonly ECCENTRICITY: string;
  readonly INCLINATION: string;
  readonly RA_OF_ASC_NODE: string;
  readonly ARG_OF_PERICENTER: string;
  readonly MEAN_ANOMALY: string;
  readonly EPHEMERIS_TYPE: "0";
  readonly CLASSIFICATION_TYPE: "U";
  readonly NORAD_CAT_ID: string;
  readonly ELEMENT_SET_NO: string;
  readonly REV_AT_EPOCH: string;
  readonly BSTAR: string;
  readonly MEAN_MOTION_DOT: string;
  readonly MEAN_MOTION_DDOT: string;
}
export interface SyntheticSatellite {
  readonly id: string;
  readonly name: string;
  readonly operator: string;
  readonly constellationId: string;
  readonly constellationName: string;
  readonly omm: OmmElements;
  readonly sensorType: SensorType;
  readonly orbitClass: OrbitClass;
  /** Representative semi-major-axis altitude for elliptical records. */
  readonly altitudeKm: number;
  readonly inclinationDeg: number;
  readonly periodMinutes: number;
  readonly swathWidthKm: number;
  readonly nominalResolutionM: number;
  readonly offNadirLimitDeg: number;
  readonly status: SatelliteStatus;
  readonly colorKey: CatalogueColorKey;
  readonly launchYear: number;
  readonly perigeeAltitudeKm?: number;
  readonly apogeeAltitudeKm?: number;
}

export interface Constellation {
  readonly id: string;
  readonly name: string;
  readonly operator: string;
  readonly orbitClass: OrbitClass;
  readonly colorKey: CatalogueColorKey;
  readonly satelliteIds: readonly string[];
}

export interface Vector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface MutableVector3 {
  x: number;
  y: number;
  z: number;
}

export interface GeodeticPoint {
  /** Geodetic latitude in degrees. */
  readonly latitudeDeg: number;
  /** Longitude normalized to [-180, 180). */
  readonly longitudeDeg: number;
  readonly altitudeKm: number;
}

export interface PropagatedState {
  readonly at: Date;
  readonly eciPositionKm: Vector3;
  readonly eciVelocityKmS: Vector3;
  readonly method: "satellite.js-sgp4" | "deterministic-kepler";
}

export interface GroundTrackPoint extends GeodeticPoint {
  readonly at: Date;
  readonly satelliteId?: string;
}

export type AoiGeometry =
  | {
      readonly type: "point";
      readonly latitudeDeg: number;
      readonly longitudeDeg: number;
    }
  | {
      readonly type: "circle";
      readonly center: {
        readonly latitudeDeg: number;
        readonly longitudeDeg: number;
      };
      readonly radiusKm: number;
    }
  | {
      readonly type: "rectangle";
      readonly westDeg: number;
      readonly southDeg: number;
      readonly eastDeg: number;
      readonly northDeg: number;
    }
  | {
      readonly type: "polygon";
      readonly vertices: readonly {
        readonly latitudeDeg: number;
        readonly longitudeDeg: number;
      }[];
    };

export interface OpportunityWindow {
  readonly id: string;
  readonly satelliteId: string;
  readonly satelliteName: string;
  readonly constellationId: string;
  readonly sensorType: SensorType;
  readonly start: Date;
  readonly peak: Date;
  readonly end: Date;
  readonly durationSeconds: number;
  readonly sunElevationDeg: number;
  readonly lookAngleDeg: number;
  readonly overlapPercent: number;
  /** A deterministic, explicitly synthetic cloud estimate. */
  readonly syntheticCloudPercent: number;
  readonly confidence: "high" | "medium" | "low";
  readonly method: "approximate-ground-track";
}

export interface OpportunityFilters {
  readonly sensorTypes?: readonly SensorType[];
  readonly minimumSunElevationDeg?: number;
  readonly maximumSyntheticCloudPercent?: number;
  readonly minimumOverlapPercent?: number;
}

export interface CoverageCell {
  readonly id: string;
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
  readonly visits: number;
  readonly firstVisit?: Date;
  readonly lastVisit?: Date;
  readonly approximateRevisitMinutes?: number;
}

export interface CoverageResult {
  readonly cellSizeDeg: number;
  readonly sampleStepSeconds: number;
  readonly intensityMeaning: "observation-count";
  readonly cells: readonly CoverageCell[];
}

export interface CoverageDifferenceCell {
  readonly id: string;
  readonly latitudeDeg: number;
  readonly longitudeDeg: number;
  readonly visitsA: number;
  readonly visitsB: number;
  readonly difference: number;
}

export type TheatreMode = "overview" | "aoi" | "sunlight" | "coverage";
export type FollowView = "orbit" | "nadir" | "ground-track";

export interface OrbitalUrlState {
  readonly mode?: TheatreMode;
  readonly atUtc?: string;
  readonly selectedSatelliteId?: string;
  readonly selectedConstellationId?: string;
  readonly speed?: 0 | 1 | 60 | 600 | 3600;
  readonly follow?: FollowView;
  readonly aoi?: AoiGeometry;
  readonly cloudLayer?: boolean;
  readonly stars?: boolean;
  readonly orbitLabels?: boolean;
}
