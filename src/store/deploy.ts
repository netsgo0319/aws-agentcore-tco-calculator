import { create } from "zustand";

export type DeployTarget = "agentcore" | "eks" | "ecs" | "ec2";
export type DeployPhase = "idle" | "deploying" | "running" | "cleaning" | "done" | "error";

export interface PlatformStatus {
  phase: DeployPhase;
  url?: string;
  startedAt?: number;
  metrics: {
    requests: number;
    avgLatencyMs: number;
    errorCount: number;
    estimatedCostUsd: number;
  };
  error?: string;
}

export interface DeployState {
  selectedTargets: DeployTarget[];
  testDurationMinutes: number;
  concurrentUsers: number;
  turnsPerSession: number;
  platforms: Record<DeployTarget, PlatformStatus>;
  overallPhase: DeployPhase;
  elapsedSeconds: number;

  setSelectedTargets: (targets: DeployTarget[]) => void;
  setTestDuration: (minutes: number) => void;
  setConcurrentUsers: (n: number) => void;
  setTurnsPerSession: (n: number) => void;
  setPlatformStatus: (target: DeployTarget, status: Partial<PlatformStatus>) => void;
  setOverallPhase: (phase: DeployPhase) => void;
  setElapsedSeconds: (s: number) => void;
  updatePlatformMetrics: (target: DeployTarget, metrics: Partial<PlatformStatus["metrics"]>) => void;
  reset: () => void;
}

const defaultPlatformStatus = (): PlatformStatus => ({
  phase: "idle",
  metrics: { requests: 0, avgLatencyMs: 0, errorCount: 0, estimatedCostUsd: 0 },
});

export const useDeployStore = create<DeployState>((set) => ({
  selectedTargets: ["ecs"],
  testDurationMinutes: 30,
  concurrentUsers: 5,
  turnsPerSession: 10,
  platforms: {
    agentcore: defaultPlatformStatus(),
    eks: defaultPlatformStatus(),
    ecs: defaultPlatformStatus(),
    ec2: defaultPlatformStatus(),
  },
  overallPhase: "idle",
  elapsedSeconds: 0,

  setSelectedTargets: (targets) => set({ selectedTargets: targets }),
  setTestDuration: (minutes) => set({ testDurationMinutes: minutes }),
  setConcurrentUsers: (n) => set({ concurrentUsers: n }),
  setTurnsPerSession: (n) => set({ turnsPerSession: n }),

  setPlatformStatus: (target, status) =>
    set((state) => ({
      platforms: {
        ...state.platforms,
        [target]: { ...state.platforms[target], ...status },
      },
    })),

  setOverallPhase: (phase) => set({ overallPhase: phase }),
  setElapsedSeconds: (s) => set({ elapsedSeconds: s }),

  updatePlatformMetrics: (target, metrics) =>
    set((state) => ({
      platforms: {
        ...state.platforms,
        [target]: {
          ...state.platforms[target],
          metrics: { ...state.platforms[target].metrics, ...metrics },
        },
      },
    })),

  reset: () =>
    set({
      platforms: {
        agentcore: defaultPlatformStatus(),
        eks: defaultPlatformStatus(),
        ecs: defaultPlatformStatus(),
        ec2: defaultPlatformStatus(),
      },
      overallPhase: "idle",
      elapsedSeconds: 0,
    }),
}));
