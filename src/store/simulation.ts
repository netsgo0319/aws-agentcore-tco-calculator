import { create } from "zustand";
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  SimulationParams,
} from "@/lib/calculator/types";
import { DEFAULT_LABOR } from "@/lib/presets";

interface SimulationState {
  scenarioId: string | null;
  workload: WorkloadParams;
  features: FeatureFlags;
  labor: LaborParams;
  wizardStep: number;

  setScenarioId: (id: string | null) => void;
  setWorkload: (workload: Partial<WorkloadParams>) => void;
  setFeatures: (features: Partial<FeatureFlags>) => void;
  setLabor: (labor: Partial<LaborParams>) => void;
  setWizardStep: (step: number) => void;
  loadPreset: (workload: WorkloadParams, features: FeatureFlags) => void;
  getSimulationParams: () => SimulationParams;
}

const DEFAULT_WORKLOAD: WorkloadParams = {
  monthlyActiveUsers: 1000,
  sessionsPerUserPerDay: 3,
  turnsPerSession: 15,
  sessionDurationMinutes: 10,
  toolCallRatePerTurn: 0.4,
};

const DEFAULT_FEATURES: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: false,
  gateway: true,
  observability: false,
  policyEngine: false,
  codeInterpreter: false,
  evaluations: false,
};

export const useSimulationStore = create<SimulationState>((set, get) => ({
  scenarioId: null,
  workload: DEFAULT_WORKLOAD,
  features: DEFAULT_FEATURES,
  labor: DEFAULT_LABOR,
  wizardStep: 1,

  setScenarioId: (id) => set({ scenarioId: id }),

  setWorkload: (partial) =>
    set((state) => ({ workload: { ...state.workload, ...partial } })),

  setFeatures: (partial) =>
    set((state) => ({ features: { ...state.features, ...partial } })),

  setLabor: (partial) =>
    set((state) => ({ labor: { ...state.labor, ...partial } })),

  setWizardStep: (step) => set({ wizardStep: step }),

  loadPreset: (workload, features) =>
    set({ workload, features }),

  getSimulationParams: () => {
    const { workload, features, labor } = get();
    return { workload, features, labor };
  },
}));

export function encodeParamsToURL(params: SimulationParams): string {
  return btoa(JSON.stringify(params));
}

export function decodeParamsFromURL(encoded: string): SimulationParams | null {
  try {
    return JSON.parse(atob(encoded));
  } catch {
    return null;
  }
}
