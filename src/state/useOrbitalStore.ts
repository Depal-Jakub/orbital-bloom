import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SceneMode = "overview" | "aoi" | "sunlight" | "coverage";
export type FollowView = "off" | "orbit" | "nadir" | "ground-track";
export type PanelId =
  | "none"
  | "inspector"
  | "layers"
  | "method"
  | "exports"
  | "performance"
  | "shortcuts"
  | "data";
export type QualityLevel = "auto" | "low" | "high";
export type AoiShape = "point" | "circle" | "rectangle" | "polygon";

export interface AoiState {
  shape: AoiShape;
  center: [number, number];
  radiusKm: number;
  vertices: Array<[number, number]>;
  committed: boolean;
}

export interface LayerState {
  clouds: boolean;
  stars: boolean;
  orbitLabels: boolean;
  graticule: boolean;
  groundTrack: boolean;
  footprints: boolean;
  moon: boolean;
}

interface OrbitalState {
  entered: boolean;
  sceneReady: boolean;
  mode: SceneMode;
  panel: PanelId;
  selectedId: string;
  simulatedTimeMs: number;
  playing: boolean;
  speed: 1 | 60 | 600 | 3600;
  rangeHours: 6 | 24 | 72 | 168;
  followView: FollowView;
  followDistance: 1 | 2 | 3;
  offNadirDeg: number;
  quality: QualityLevel;
  layers: LayerState;
  aoi: AoiState | null;
  aoiTool: AoiShape;
  aoiDrawing: boolean;
  selectedConstellationA: string;
  selectedConstellationB: string;
  coverageCompare: "a" | "b" | "difference";
  choreographyStep: number;
  choreographyPlaying: boolean;
  reducedMotion: boolean;
  localResetNonce: number;
  enter: () => void;
  setSceneReady: (ready: boolean) => void;
  setMode: (mode: SceneMode) => void;
  setPanel: (panel: PanelId) => void;
  selectSatellite: (id: string) => void;
  setTime: (timeMs: number) => void;
  tick: (realDeltaMs: number) => void;
  togglePlaying: () => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: 1 | 60 | 600 | 3600) => void;
  setRangeHours: (hours: 6 | 24 | 72 | 168) => void;
  setFollowView: (view: FollowView) => void;
  cycleFollowDistance: () => void;
  setOffNadir: (degrees: number) => void;
  setQuality: (quality: QualityLevel) => void;
  toggleLayer: (key: keyof LayerState) => void;
  beginAoi: (shape?: AoiShape) => void;
  setAoi: (aoi: AoiState | null) => void;
  setAoiTool: (shape: AoiShape) => void;
  clearAoi: () => void;
  setCoverageCompare: (value: "a" | "b" | "difference") => void;
  setConstellation: (side: "a" | "b", value: string) => void;
  startChoreography: () => void;
  setChoreographyPlaying: (playing: boolean) => void;
  setChoreographyStep: (step: number) => void;
  exitChoreography: () => void;
  setReducedMotion: (reduced: boolean) => void;
  resetView: () => void;
  resetAll: () => void;
}

const INITIAL_TIME = Date.UTC(2026, 6, 28, 18, 42, 16);

const initialLayers: LayerState = {
  clouds: true,
  stars: true,
  orbitLabels: true,
  graticule: false,
  groundTrack: true,
  footprints: true,
  moon: false,
};

export const useOrbitalStore = create<OrbitalState>()(
  persist(
    (set, get) => ({
      entered: false,
      sceneReady: false,
      mode: "overview",
      panel: "inspector",
      selectedId: "iris-07",
      simulatedTimeMs: INITIAL_TIME,
      playing: true,
      speed: 60,
      rangeHours: 6,
      followView: "off",
      followDistance: 2,
      offNadirDeg: 0,
      quality: "auto",
      layers: initialLayers,
      aoi: {
        shape: "circle",
        center: [13.4, 52.2],
        radiusKm: 420,
        vertices: [],
        committed: true,
      },
      aoiTool: "circle",
      aoiDrawing: false,
      selectedConstellationA: "aurora-lens",
      selectedConstellationB: "meridian-arc",
      coverageCompare: "a",
      choreographyStep: -1,
      choreographyPlaying: false,
      reducedMotion: false,
      localResetNonce: 0,
      enter: () => set({ entered: true }),
      setSceneReady: (sceneReady) => set({ sceneReady }),
      setMode: (mode) =>
        set({
          mode,
          panel: mode === "coverage" ? "none" : get().panel,
          aoiDrawing: mode === "aoi" ? get().aoiDrawing : false,
        }),
      setPanel: (panel) => set({ panel }),
      selectSatellite: (selectedId) =>
        set({ selectedId, panel: "inspector", offNadirDeg: 0 }),
      setTime: (simulatedTimeMs) => set({ simulatedTimeMs }),
      tick: (realDeltaMs) => {
        const state = get();
        if (!state.playing || !state.entered || state.choreographyPlaying) return;
        set({ simulatedTimeMs: state.simulatedTimeMs + realDeltaMs * state.speed });
      },
      togglePlaying: () => set((state) => ({ playing: !state.playing })),
      setPlaying: (playing) => set({ playing }),
      setSpeed: (speed) => set({ speed }),
      setRangeHours: (rangeHours) => set({ rangeHours }),
      setFollowView: (followView) => set({ followView }),
      cycleFollowDistance: () =>
        set((state) => ({
          followDistance: state.followDistance === 3 ? 1 : ((state.followDistance + 1) as 2 | 3),
        })),
      setOffNadir: (offNadirDeg) => set({ offNadirDeg }),
      setQuality: (quality) => set({ quality }),
      toggleLayer: (key) =>
        set((state) => ({
          layers: { ...state.layers, [key]: !state.layers[key] },
        })),
      beginAoi: (shape) =>
        set({
          mode: "aoi",
          panel: "inspector",
          aoiTool: shape ?? get().aoiTool,
          aoiDrawing: true,
        }),
      setAoi: (aoi) => set({ aoi, aoiDrawing: Boolean(aoi && !aoi.committed) }),
      setAoiTool: (aoiTool) => set({ aoiTool }),
      clearAoi: () => set({ aoi: null, aoiDrawing: false }),
      setCoverageCompare: (coverageCompare) => set({ coverageCompare }),
      setConstellation: (side, value) =>
        set(side === "a" ? { selectedConstellationA: value } : { selectedConstellationB: value }),
      startChoreography: () =>
        set({
          choreographyStep: 0,
          choreographyPlaying: true,
          playing: false,
          panel: "none",
        }),
      setChoreographyPlaying: (choreographyPlaying) => set({ choreographyPlaying }),
      setChoreographyStep: (choreographyStep) =>
        set({ choreographyStep: Math.min(4, Math.max(0, choreographyStep)) }),
      exitChoreography: () =>
        set({
          choreographyStep: -1,
          choreographyPlaying: false,
          mode: "overview",
          playing: true,
        }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      resetView: () =>
        set({
          mode: "overview",
          panel: "inspector",
          followView: "off",
          offNadirDeg: 0,
          choreographyStep: -1,
          choreographyPlaying: false,
        }),
      resetAll: () => {
        localStorage.removeItem("orbital-bloom-state");
        set({
          entered: true,
          sceneReady: get().sceneReady,
          mode: "overview",
          panel: "inspector",
          selectedId: "iris-07",
          simulatedTimeMs: INITIAL_TIME,
          playing: true,
          speed: 60,
          rangeHours: 6,
          followView: "off",
          followDistance: 2,
          offNadirDeg: 0,
          quality: "auto",
          layers: initialLayers,
          aoi: null,
          aoiTool: "circle",
          aoiDrawing: false,
          selectedConstellationA: "aurora-lens",
          selectedConstellationB: "meridian-arc",
          coverageCompare: "a",
          choreographyStep: -1,
          choreographyPlaying: false,
          localResetNonce: get().localResetNonce + 1,
        });
      },
    }),
    {
      name: "orbital-bloom-state",
      partialize: (state) => ({
        quality: state.quality,
        layers: state.layers,
        speed: state.speed,
        selectedId: state.selectedId,
      }),
    },
  ),
);
