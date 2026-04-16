# Phase 1: Cost Simulator MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive web tool that compares AWS AgentCore TCO against self-managed EKS/ECS/EC2, with 8 scenario presets, real-time parameter adjustment, and URL sharing.

**Architecture:** Next.js 15 App Router with client-side cost calculation engine (pure functions), Zustand state synced to URL params via nuqs, and next-intl for Korean/English i18n. The wizard flow guides users through scenario selection → parameter config → feature toggles, then lands on a bento-grid dashboard with live charts.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS v4, shadcn/ui, Tremor, Recharts, Framer Motion, Zustand, nuqs, next-intl, Vitest, Geist font, Lucide icons

---

## File Map

```
compare-eks-agentruntime/
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx                 # Locale layout with next-intl provider
│   │   │   ├── page.tsx                   # Landing page
│   │   │   ├── wizard/
│   │   │   │   └── page.tsx               # 3-step wizard page
│   │   │   └── dashboard/
│   │   │       └── page.tsx               # Dashboard page
│   │   └── layout.tsx                     # Root layout (Geist font, Tailwind)
│   ├── components/
│   │   ├── ui/                            # shadcn/ui (auto-generated via CLI)
│   │   ├── layout/
│   │   │   ├── Header.tsx                 # App header with locale switch + share
│   │   │   └── LocaleSwitcher.tsx         # KR/EN toggle
│   │   ├── wizard/
│   │   │   ├── ScenarioSelector.tsx       # Step 1: scenario card grid
│   │   │   ├── WorkloadConfig.tsx         # Step 2: workload parameter sliders
│   │   │   └── FeatureToggle.tsx          # Step 3: AgentCore feature checkboxes
│   │   └── dashboard/
│   │       ├── CostSummaryCards.tsx        # 4 comparison cards with animated numbers
│   │       ├── CostBreakdownChart.tsx      # Stacked bar chart
│   │       ├── ScalingCurve.tsx            # Line chart (users vs cost)
│   │       ├── HiddenCostHighlight.tsx     # Text callouts for hidden costs
│   │       └── ParameterPanel.tsx          # Left sidebar: sliders + toggles
│   ├── lib/
│   │   ├── calculator/
│   │   │   ├── types.ts                   # All shared types & interfaces
│   │   │   ├── pricing.ts                 # AWS pricing constants
│   │   │   ├── agentcore.ts               # AgentCore cost calculator
│   │   │   ├── eks.ts                     # EKS self-managed cost calculator
│   │   │   ├── ecs.ts                     # ECS self-managed cost calculator
│   │   │   ├── ec2.ts                     # EC2 self-managed cost calculator
│   │   │   ├── hidden-costs.ts            # Labor & hidden cost calculator
│   │   │   └── index.ts                   # Unified calculateAll entry point
│   │   └── presets.ts                     # 8 scenario presets + custom
│   ├── store/
│   │   └── simulation.ts                  # Zustand store with URL sync
│   └── i18n/
│       ├── request.ts                     # next-intl request config
│       └── routing.ts                     # next-intl routing config
├── messages/
│   ├── ko.json                            # Korean translations
│   └── en.json                            # English translations
├── __tests__/
│   └── calculator/
│       ├── agentcore.test.ts
│       ├── eks.test.ts
│       ├── ecs.test.ts
│       ├── ec2.test.ts
│       └── hidden-costs.test.ts
├── middleware.ts                           # next-intl middleware for locale routing
├── next.config.ts
├── vitest.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── components.json                        # shadcn/ui config
└── package.json
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `vitest.config.ts`, `components.json`, `src/app/layout.tsx`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`

- [ ] **Step 1: Initialize Next.js project**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
```

Expected: Project created with `src/app/` structure, `package.json`, `next.config.ts`, etc.

- [ ] **Step 2: Install core dependencies**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm install zustand nuqs next-intl recharts framer-motion lucide-react @tremor/react
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react
```

- [ ] **Step 3: Initialize shadcn/ui**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx shadcn@latest init -d
```

Expected: `components.json` created, `src/components/ui/` directory ready.

- [ ] **Step 4: Add shadcn/ui components needed for the project**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx shadcn@latest add button card slider switch label badge separator tabs
```

- [ ] **Step 5: Create Vitest config**

Create `vitest.config.ts`:

```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 6: Add test script to package.json**

Add to `scripts` in `package.json`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 7: Install Geist font**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm install geist
```

- [ ] **Step 8: Update root layout with Geist font**

Replace `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentCore TCO Comparison",
  description:
    "Compare AWS AgentCore vs Self-Managed (EKS/ECS/EC2) Total Cost of Ownership",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans antialiased bg-stone-50 text-stone-900">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 9: Verify dev server starts**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm run dev &
sleep 5
curl -s http://localhost:3000 | head -20
kill %1
```

Expected: HTML output from Next.js dev server.

- [ ] **Step 10: Initialize git and commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git init
echo "node_modules/\n.next/\n.env.local" > .gitignore
git add -A
git commit -m "feat: initialize Next.js project with shadcn/ui, Tremor, Tailwind, Vitest"
```

---

### Task 2: Types & Pricing Constants

**Files:**
- Create: `src/lib/calculator/types.ts`, `src/lib/calculator/pricing.ts`

- [ ] **Step 1: Define all shared types**

Create `src/lib/calculator/types.ts`:

```typescript
export type AgentCoreFeature =
  | "sessionManagement"
  | "shortTermMemory"
  | "longTermMemory"
  | "gateway"
  | "observability"
  | "policyEngine"
  | "codeInterpreter"
  | "evaluations";

export interface WorkloadParams {
  monthlyActiveUsers: number;
  sessionsPerUserPerDay: number;
  turnsPerSession: number;
  sessionDurationMinutes: number;
  toolCallRatePerTurn: number;
}

export interface FeatureFlags {
  sessionManagement: boolean;
  shortTermMemory: boolean;
  longTermMemory: boolean;
  gateway: boolean;
  observability: boolean;
  policyEngine: boolean;
  codeInterpreter: boolean;
  evaluations: boolean;
}

export interface LaborParams {
  includeLabor: boolean;
  engineerMonthlySalary: number;
  amortizationMonths: number;
}

export interface SimulationParams {
  workload: WorkloadParams;
  features: FeatureFlags;
  labor: LaborParams;
}

export interface CostBreakdown {
  compute: number;
  memory: number;
  gateway: number;
  observability: number;
  security: number;
  codeInterpreter: number;
  evaluations: number;
  laborDevelopment: number;
  laborOperations: number;
}

export interface ProviderCost {
  provider: "agentcore" | "eks" | "ecs" | "ec2";
  totalMonthlyCost: number;
  breakdown: CostBreakdown;
}

export interface SimulationResult {
  agentcore: ProviderCost;
  eks: ProviderCost;
  ecs: ProviderCost;
  ec2: ProviderCost;
}

export interface ScalingPoint {
  users: number;
  agentcore: number;
  eks: number;
  ecs: number;
  ec2: number;
}
```

- [ ] **Step 2: Define AWS pricing constants**

Create `src/lib/calculator/pricing.ts`:

```typescript
export const AGENTCORE_PRICING = {
  runtime: {
    vcpuPerHour: 0.0895,
    gbPerHour: 0.00945,
  },
  shortTermMemory: {
    perEvent: 0.00025,
  },
  longTermMemory: {
    perMonthStored: 0.00075,
    avgKbPerUser: 50,
  },
  gateway: {
    perApiInvocation: 0.000005,
    perSearchCall: 0.000025,
    perToolMonth: 0.0002,
    avgToolsPerAgent: 5,
  },
  observability: {
    includedInRuntime: true,
  },
  policyEngine: {
    perAuthRequest: 0.000025,
  },
  codeInterpreter: {
    vcpuPerHour: 0.0895,
    gbPerHour: 0.00945,
    avgVcpu: 1,
    avgGb: 2,
  },
  evaluations: {
    inputPerMillionTokens: 2.4,
    outputPerMillionTokens: 12.0,
    avgInputTokensPerEval: 500,
    avgOutputTokensPerEval: 200,
  },
} as const;

export const EKS_PRICING = {
  controlPlane: {
    perHour: 0.1,
  },
  workerNode: {
    instanceType: "m5.xlarge",
    vcpu: 4,
    memoryGb: 16,
    perHour: 0.192,
  },
  networking: {
    natGatewayPerHour: 0.045,
    dataTransferPerGb: 0.09,
  },
  storage: {
    ebsPerGbMonth: 0.1,
  },
} as const;

export const ECS_PRICING = {
  fargateSpot: false,
  fargate: {
    vcpuPerHour: 0.04048,
    gbPerHour: 0.004445,
  },
  networking: {
    dataTransferPerGb: 0.09,
  },
  storage: {
    ephemeralPerGbMonth: 0.0,
    efsPerGbMonth: 0.3,
  },
} as const;

export const EC2_PRICING = {
  instance: {
    instanceType: "m5.xlarge",
    vcpu: 4,
    memoryGb: 16,
    perHour: 0.192,
  },
  networking: {
    dataTransferPerGb: 0.09,
  },
  storage: {
    ebsPerGbMonth: 0.1,
  },
  loadBalancer: {
    perHour: 0.0225,
    perLcuHour: 0.008,
  },
} as const;

export const ADDON_PRICING = {
  redis: {
    cacheNodePerHour: 0.068,
    instanceType: "cache.r6g.large",
  },
  dynamodb: {
    writePerMillion: 1.25,
    readPerMillion: 0.25,
    storagePerGbMonth: 0.25,
  },
  opensearch: {
    instancePerHour: 0.269,
    instanceType: "r6g.large.search",
    storagePerGbMonth: 0.135,
  },
  cloudwatch: {
    logIngestionPerGb: 0.5,
    dashboardPerMonth: 3.0,
    metricsPerMonth: 0.3,
    avgLogGbPerMonth: 10,
  },
  apiGateway: {
    perMillionRequests: 3.5,
  },
  lambda: {
    perMillionRequests: 0.2,
    perGbSecond: 0.0000166667,
  },
} as const;

export const LABOR_ESTIMATES = {
  sessionManagement: { devMonths: 2, opsHoursPerMonth: 8 },
  shortTermMemory: { devMonths: 1, opsHoursPerMonth: 4 },
  longTermMemory: { devMonths: 3, opsHoursPerMonth: 12 },
  gateway: { devMonths: 2, opsHoursPerMonth: 8 },
  observability: { devMonths: 2, opsHoursPerMonth: 16 },
  policyEngine: { devMonths: 3, opsHoursPerMonth: 8 },
  codeInterpreter: { devMonths: 4, opsHoursPerMonth: 12 },
  evaluations: { devMonths: 2, opsHoursPerMonth: 8 },
  baseInfraOpsHoursPerMonth: 20,
} as const;

export const HOURS_PER_MONTH = 730;
export const DAYS_PER_MONTH = 30;
export const WORKING_HOURS_PER_MONTH = 160;
```

- [ ] **Step 3: Commit types and pricing**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/types.ts src/lib/calculator/pricing.ts
git commit -m "feat: define shared types and AWS pricing constants"
```

---

### Task 3: AgentCore Cost Calculator (TDD)

**Files:**
- Create: `src/lib/calculator/agentcore.ts`
- Test: `__tests__/calculator/agentcore.test.ts`

- [ ] **Step 1: Write the failing test**

Create `__tests__/calculator/agentcore.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { calculateAgentCoreCost } from "@/lib/calculator/agentcore";
import type { WorkloadParams, FeatureFlags } from "@/lib/calculator/types";

const baseWorkload: WorkloadParams = {
  monthlyActiveUsers: 1000,
  sessionsPerUserPerDay: 3,
  turnsPerSession: 15,
  sessionDurationMinutes: 10,
  toolCallRatePerTurn: 0.4,
};

const allFeaturesOn: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: true,
  gateway: true,
  observability: true,
  policyEngine: true,
  codeInterpreter: true,
  evaluations: true,
};

const minimalFeatures: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: false,
  longTermMemory: false,
  gateway: false,
  observability: false,
  policyEngine: false,
  codeInterpreter: false,
  evaluations: false,
};

describe("calculateAgentCoreCost", () => {
  it("returns a ProviderCost with provider 'agentcore'", () => {
    const result = calculateAgentCoreCost(baseWorkload, allFeaturesOn);
    expect(result.provider).toBe("agentcore");
  });

  it("always includes compute cost for runtime", () => {
    const result = calculateAgentCoreCost(baseWorkload, minimalFeatures);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("includes short-term memory cost when feature is on", () => {
    const result = calculateAgentCoreCost(baseWorkload, {
      ...minimalFeatures,
      shortTermMemory: true,
    });
    expect(result.breakdown.memory).toBeGreaterThan(0);
  });

  it("has zero memory cost when both memory features are off", () => {
    const result = calculateAgentCoreCost(baseWorkload, minimalFeatures);
    expect(result.breakdown.memory).toBe(0);
  });

  it("has zero gateway cost when gateway is off", () => {
    const result = calculateAgentCoreCost(baseWorkload, minimalFeatures);
    expect(result.breakdown.gateway).toBe(0);
  });

  it("totalMonthlyCost equals sum of all breakdown items", () => {
    const result = calculateAgentCoreCost(baseWorkload, allFeaturesOn);
    const sumOfBreakdown =
      result.breakdown.compute +
      result.breakdown.memory +
      result.breakdown.gateway +
      result.breakdown.observability +
      result.breakdown.security +
      result.breakdown.codeInterpreter +
      result.breakdown.evaluations +
      result.breakdown.laborDevelopment +
      result.breakdown.laborOperations;
    expect(result.totalMonthlyCost).toBeCloseTo(sumOfBreakdown, 2);
  });

  it("never includes labor costs (AgentCore is managed)", () => {
    const result = calculateAgentCoreCost(baseWorkload, allFeaturesOn);
    expect(result.breakdown.laborDevelopment).toBe(0);
    expect(result.breakdown.laborOperations).toBe(0);
  });

  it("scales with user count", () => {
    const small = calculateAgentCoreCost(
      { ...baseWorkload, monthlyActiveUsers: 100 },
      allFeaturesOn
    );
    const large = calculateAgentCoreCost(
      { ...baseWorkload, monthlyActiveUsers: 10000 },
      allFeaturesOn
    );
    expect(large.totalMonthlyCost).toBeGreaterThan(small.totalMonthlyCost);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/agentcore.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/calculator/agentcore'`

- [ ] **Step 3: Implement AgentCore calculator**

Create `src/lib/calculator/agentcore.ts`:

```typescript
import type {
  WorkloadParams,
  FeatureFlags,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  AGENTCORE_PRICING,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
} from "./pricing";

function deriveMonthlyVolumes(w: WorkloadParams) {
  const monthlySessions =
    w.monthlyActiveUsers * w.sessionsPerUserPerDay * DAYS_PER_MONTH;
  const monthlyTurns = monthlySessions * w.turnsPerSession;
  const monthlyToolCalls = monthlyTurns * w.toolCallRatePerTurn;
  const totalSessionHours =
    (monthlySessions * w.sessionDurationMinutes) / 60;
  return { monthlySessions, monthlyTurns, monthlyToolCalls, totalSessionHours };
}

export function calculateAgentCoreCost(
  workload: WorkloadParams,
  features: FeatureFlags
): ProviderCost {
  const { monthlySessions, monthlyTurns, monthlyToolCalls, totalSessionHours } =
    deriveMonthlyVolumes(workload);

  const p = AGENTCORE_PRICING;

  const compute =
    totalSessionHours * p.runtime.vcpuPerHour +
    totalSessionHours * 2 * p.runtime.gbPerHour;

  let memory = 0;
  if (features.shortTermMemory) {
    memory += monthlyTurns * p.shortTermMemory.perEvent;
  }
  if (features.longTermMemory) {
    const storedKb = workload.monthlyActiveUsers * p.longTermMemory.avgKbPerUser;
    memory += storedKb * p.longTermMemory.perMonthStored;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      monthlyToolCalls * p.gateway.perApiInvocation +
      monthlyToolCalls * 0.1 * p.gateway.perSearchCall +
      p.gateway.avgToolsPerAgent * p.gateway.perToolMonth;
  }

  const observability = 0;

  let security = 0;
  if (features.policyEngine) {
    security += monthlyTurns * p.policyEngine.perAuthRequest;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    const ciHours = totalSessionHours * 0.3;
    codeInterpreter +=
      ciHours * p.codeInterpreter.avgVcpu * p.codeInterpreter.vcpuPerHour +
      ciHours * p.codeInterpreter.avgGb * p.codeInterpreter.gbPerHour;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    const inputTokens = evalCount * p.evaluations.avgInputTokensPerEval;
    const outputTokens = evalCount * p.evaluations.avgOutputTokensPerEval;
    evaluations +=
      (inputTokens / 1_000_000) * p.evaluations.inputPerMillionTokens +
      (outputTokens / 1_000_000) * p.evaluations.outputPerMillionTokens;
  }

  const breakdown: CostBreakdown = {
    compute,
    memory,
    gateway,
    observability,
    security,
    codeInterpreter,
    evaluations,
    laborDevelopment: 0,
    laborOperations: 0,
  };

  const totalMonthlyCost = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return { provider: "agentcore", totalMonthlyCost, breakdown };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/agentcore.test.ts
```

Expected: All 8 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/agentcore.ts __tests__/calculator/agentcore.test.ts
git commit -m "feat: AgentCore cost calculator with tests"
```

---

### Task 4: EKS Cost Calculator (TDD)

**Files:**
- Create: `src/lib/calculator/eks.ts`
- Test: `__tests__/calculator/eks.test.ts`

- [ ] **Step 1: Write the failing test**

Create `__tests__/calculator/eks.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { calculateEksCost } from "@/lib/calculator/eks";
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
} from "@/lib/calculator/types";

const baseWorkload: WorkloadParams = {
  monthlyActiveUsers: 1000,
  sessionsPerUserPerDay: 3,
  turnsPerSession: 15,
  sessionDurationMinutes: 10,
  toolCallRatePerTurn: 0.4,
};

const allFeaturesOn: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: true,
  gateway: true,
  observability: true,
  policyEngine: true,
  codeInterpreter: true,
  evaluations: true,
};

const laborOn: LaborParams = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

const laborOff: LaborParams = {
  includeLabor: false,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

describe("calculateEksCost", () => {
  it("returns provider 'eks'", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.provider).toBe("eks");
  });

  it("always includes EKS control plane cost in compute", () => {
    const minFeatures: FeatureFlags = {
      sessionManagement: false,
      shortTermMemory: false,
      longTermMemory: false,
      gateway: false,
      observability: false,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    };
    const result = calculateEksCost(baseWorkload, minFeatures, laborOff);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("includes labor costs when includeLabor is true", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    expect(result.breakdown.laborDevelopment).toBeGreaterThan(0);
    expect(result.breakdown.laborOperations).toBeGreaterThan(0);
  });

  it("has zero labor costs when includeLabor is false", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.breakdown.laborDevelopment).toBe(0);
    expect(result.breakdown.laborOperations).toBe(0);
  });

  it("totalMonthlyCost equals sum of breakdown", () => {
    const result = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    const sum = Object.values(result.breakdown).reduce((a, b) => a + b, 0);
    expect(result.totalMonthlyCost).toBeCloseTo(sum, 2);
  });

  it("costs more with labor than without", () => {
    const withLabor = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    const withoutLabor = calculateEksCost(
      baseWorkload,
      allFeaturesOn,
      laborOff
    );
    expect(withLabor.totalMonthlyCost).toBeGreaterThan(
      withoutLabor.totalMonthlyCost
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/eks.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/calculator/eks'`

- [ ] **Step 3: Implement EKS calculator**

Create `src/lib/calculator/eks.ts`:

```typescript
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  EKS_PRICING,
  ADDON_PRICING,
  LABOR_ESTIMATES,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
  WORKING_HOURS_PER_MONTH,
} from "./pricing";

function estimateNodeCount(peakConcurrentSessions: number): number {
  const sessionsPerNode = 20;
  return Math.max(2, Math.ceil(peakConcurrentSessions / sessionsPerNode));
}

export function calculateEksCost(
  workload: WorkloadParams,
  features: FeatureFlags,
  labor: LaborParams
): ProviderCost {
  const monthlySessions =
    workload.monthlyActiveUsers *
    workload.sessionsPerUserPerDay *
    DAYS_PER_MONTH;
  const monthlyTurns = monthlySessions * workload.turnsPerSession;
  const monthlyToolCalls = monthlyTurns * workload.toolCallRatePerTurn;
  const peakConcurrent = Math.ceil(
    (workload.monthlyActiveUsers * workload.sessionsPerUserPerDay) / 24
  );
  const nodeCount = estimateNodeCount(peakConcurrent);

  const p = EKS_PRICING;

  const controlPlane = p.controlPlane.perHour * HOURS_PER_MONTH;
  const workerNodes = nodeCount * p.workerNode.perHour * HOURS_PER_MONTH;
  const nat = p.networking.natGatewayPerHour * HOURS_PER_MONTH;
  const storage = nodeCount * 50 * p.storage.ebsPerGbMonth;
  const compute = controlPlane + workerNodes + nat + storage;

  let memory = 0;
  if (features.shortTermMemory || features.sessionManagement) {
    memory += ADDON_PRICING.redis.cacheNodePerHour * HOURS_PER_MONTH;
  }
  if (features.longTermMemory) {
    memory +=
      ADDON_PRICING.opensearch.instancePerHour * HOURS_PER_MONTH +
      workload.monthlyActiveUsers * 0.05 * ADDON_PRICING.opensearch.storagePerGbMonth;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      (monthlyToolCalls / 1_000_000) * ADDON_PRICING.apiGateway.perMillionRequests +
      ADDON_PRICING.lambda.perMillionRequests * (monthlyToolCalls / 1_000_000) +
      monthlyToolCalls * 0.1 * ADDON_PRICING.lambda.perGbSecond;
  }

  let observability = 0;
  if (features.observability) {
    observability +=
      ADDON_PRICING.cloudwatch.avgLogGbPerMonth *
        ADDON_PRICING.cloudwatch.logIngestionPerGb +
      ADDON_PRICING.cloudwatch.dashboardPerMonth * 3 +
      ADDON_PRICING.cloudwatch.metricsPerMonth * 50;
  }

  let security = 0;
  if (features.policyEngine) {
    security += 50;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    codeInterpreter += 1 * p.workerNode.perHour * HOURS_PER_MONTH;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    evaluations += evalCount * 0.005;
  }

  let laborDevelopment = 0;
  let laborOperations = 0;
  if (labor.includeLabor) {
    const le = LABOR_ESTIMATES;
    let totalDevMonths = 0;
    let totalOpsHours = le.baseInfraOpsHoursPerMonth;

    const featureKeys = Object.keys(features) as (keyof FeatureFlags)[];
    for (const key of featureKeys) {
      if (features[key] && key in le) {
        const est = le[key as keyof typeof le] as {
          devMonths: number;
          opsHoursPerMonth: number;
        };
        totalDevMonths += est.devMonths;
        totalOpsHours += est.opsHoursPerMonth;
      }
    }

    laborDevelopment =
      (totalDevMonths * labor.engineerMonthlySalary) /
      labor.amortizationMonths;
    laborOperations =
      (totalOpsHours / WORKING_HOURS_PER_MONTH) * labor.engineerMonthlySalary;
  }

  const breakdown: CostBreakdown = {
    compute,
    memory,
    gateway,
    observability,
    security,
    codeInterpreter,
    evaluations,
    laborDevelopment,
    laborOperations,
  };

  const totalMonthlyCost = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return { provider: "eks", totalMonthlyCost, breakdown };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/eks.test.ts
```

Expected: All 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/eks.ts __tests__/calculator/eks.test.ts
git commit -m "feat: EKS self-managed cost calculator with tests"
```

---

### Task 5: ECS Cost Calculator (TDD)

**Files:**
- Create: `src/lib/calculator/ecs.ts`
- Test: `__tests__/calculator/ecs.test.ts`

- [ ] **Step 1: Write the failing test**

Create `__tests__/calculator/ecs.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { calculateEcsCost } from "@/lib/calculator/ecs";
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
} from "@/lib/calculator/types";

const baseWorkload: WorkloadParams = {
  monthlyActiveUsers: 1000,
  sessionsPerUserPerDay: 3,
  turnsPerSession: 15,
  sessionDurationMinutes: 10,
  toolCallRatePerTurn: 0.4,
};

const allFeaturesOn: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: true,
  gateway: true,
  observability: true,
  policyEngine: true,
  codeInterpreter: true,
  evaluations: true,
};

const laborOff: LaborParams = {
  includeLabor: false,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

const laborOn: LaborParams = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

describe("calculateEcsCost", () => {
  it("returns provider 'ecs'", () => {
    const result = calculateEcsCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.provider).toBe("ecs");
  });

  it("compute cost uses Fargate pricing (no control plane fee)", () => {
    const result = calculateEcsCost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("ECS compute is cheaper than EKS compute (no control plane)", async () => {
    const { calculateEksCost } = await import("@/lib/calculator/eks");
    const ecs = calculateEcsCost(baseWorkload, allFeaturesOn, laborOff);
    const eks = calculateEksCost(baseWorkload, allFeaturesOn, laborOff);
    expect(ecs.breakdown.compute).toBeLessThan(eks.breakdown.compute);
  });

  it("totalMonthlyCost equals sum of breakdown", () => {
    const result = calculateEcsCost(baseWorkload, allFeaturesOn, laborOn);
    const sum = Object.values(result.breakdown).reduce((a, b) => a + b, 0);
    expect(result.totalMonthlyCost).toBeCloseTo(sum, 2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/ecs.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement ECS calculator**

Create `src/lib/calculator/ecs.ts`:

```typescript
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  ECS_PRICING,
  ADDON_PRICING,
  LABOR_ESTIMATES,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
  WORKING_HOURS_PER_MONTH,
} from "./pricing";

function estimateFargateTasks(peakConcurrentSessions: number): number {
  const sessionsPerTask = 10;
  return Math.max(2, Math.ceil(peakConcurrentSessions / sessionsPerTask));
}

export function calculateEcsCost(
  workload: WorkloadParams,
  features: FeatureFlags,
  labor: LaborParams
): ProviderCost {
  const monthlySessions =
    workload.monthlyActiveUsers *
    workload.sessionsPerUserPerDay *
    DAYS_PER_MONTH;
  const monthlyTurns = monthlySessions * workload.turnsPerSession;
  const monthlyToolCalls = monthlyTurns * workload.toolCallRatePerTurn;
  const peakConcurrent = Math.ceil(
    (workload.monthlyActiveUsers * workload.sessionsPerUserPerDay) / 24
  );
  const taskCount = estimateFargateTasks(peakConcurrent);

  const p = ECS_PRICING;

  const fargateVcpu =
    taskCount * 1 * p.fargate.vcpuPerHour * HOURS_PER_MONTH;
  const fargateMemory =
    taskCount * 2 * p.fargate.gbPerHour * HOURS_PER_MONTH;
  const compute = fargateVcpu + fargateMemory;

  let memory = 0;
  if (features.shortTermMemory || features.sessionManagement) {
    memory += ADDON_PRICING.redis.cacheNodePerHour * HOURS_PER_MONTH;
  }
  if (features.longTermMemory) {
    memory +=
      ADDON_PRICING.opensearch.instancePerHour * HOURS_PER_MONTH +
      workload.monthlyActiveUsers * 0.05 * ADDON_PRICING.opensearch.storagePerGbMonth;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      (monthlyToolCalls / 1_000_000) * ADDON_PRICING.apiGateway.perMillionRequests +
      ADDON_PRICING.lambda.perMillionRequests * (monthlyToolCalls / 1_000_000) +
      monthlyToolCalls * 0.1 * ADDON_PRICING.lambda.perGbSecond;
  }

  let observability = 0;
  if (features.observability) {
    observability +=
      ADDON_PRICING.cloudwatch.avgLogGbPerMonth *
        ADDON_PRICING.cloudwatch.logIngestionPerGb +
      ADDON_PRICING.cloudwatch.dashboardPerMonth * 3 +
      ADDON_PRICING.cloudwatch.metricsPerMonth * 50;
  }

  let security = 0;
  if (features.policyEngine) {
    security += 50;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    codeInterpreter +=
      2 * p.fargate.vcpuPerHour * HOURS_PER_MONTH +
      4 * p.fargate.gbPerHour * HOURS_PER_MONTH;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    evaluations += evalCount * 0.005;
  }

  let laborDevelopment = 0;
  let laborOperations = 0;
  if (labor.includeLabor) {
    const le = LABOR_ESTIMATES;
    let totalDevMonths = 0;
    let totalOpsHours = le.baseInfraOpsHoursPerMonth * 0.7;

    const featureKeys = Object.keys(features) as (keyof FeatureFlags)[];
    for (const key of featureKeys) {
      if (features[key] && key in le) {
        const est = le[key as keyof typeof le] as {
          devMonths: number;
          opsHoursPerMonth: number;
        };
        totalDevMonths += est.devMonths;
        totalOpsHours += est.opsHoursPerMonth;
      }
    }

    laborDevelopment =
      (totalDevMonths * labor.engineerMonthlySalary) /
      labor.amortizationMonths;
    laborOperations =
      (totalOpsHours / WORKING_HOURS_PER_MONTH) * labor.engineerMonthlySalary;
  }

  const breakdown: CostBreakdown = {
    compute,
    memory,
    gateway,
    observability,
    security,
    codeInterpreter,
    evaluations,
    laborDevelopment,
    laborOperations,
  };

  const totalMonthlyCost = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return { provider: "ecs", totalMonthlyCost, breakdown };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/ecs.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/ecs.ts __tests__/calculator/ecs.test.ts
git commit -m "feat: ECS Fargate cost calculator with tests"
```

---

### Task 6: EC2 Cost Calculator (TDD)

**Files:**
- Create: `src/lib/calculator/ec2.ts`
- Test: `__tests__/calculator/ec2.test.ts`

- [ ] **Step 1: Write the failing test**

Create `__tests__/calculator/ec2.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { calculateEc2Cost } from "@/lib/calculator/ec2";
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
} from "@/lib/calculator/types";

const baseWorkload: WorkloadParams = {
  monthlyActiveUsers: 1000,
  sessionsPerUserPerDay: 3,
  turnsPerSession: 15,
  sessionDurationMinutes: 10,
  toolCallRatePerTurn: 0.4,
};

const allFeaturesOn: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: true,
  gateway: true,
  observability: true,
  policyEngine: true,
  codeInterpreter: true,
  evaluations: true,
};

const laborOn: LaborParams = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

const laborOff: LaborParams = {
  includeLabor: false,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

describe("calculateEc2Cost", () => {
  it("returns provider 'ec2'", () => {
    const result = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.provider).toBe("ec2");
  });

  it("includes load balancer cost in compute", () => {
    const result = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOff);
    expect(result.breakdown.compute).toBeGreaterThan(0);
  });

  it("EC2 has highest labor ops cost (most management overhead)", async () => {
    const ec2 = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOn);
    const { calculateEksCost } = await import("@/lib/calculator/eks");
    const eks = calculateEksCost(baseWorkload, allFeaturesOn, laborOn);
    expect(ec2.breakdown.laborOperations).toBeGreaterThanOrEqual(
      eks.breakdown.laborOperations
    );
  });

  it("totalMonthlyCost equals sum of breakdown", () => {
    const result = calculateEc2Cost(baseWorkload, allFeaturesOn, laborOn);
    const sum = Object.values(result.breakdown).reduce((a, b) => a + b, 0);
    expect(result.totalMonthlyCost).toBeCloseTo(sum, 2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/ec2.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement EC2 calculator**

Create `src/lib/calculator/ec2.ts`:

```typescript
import type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
import {
  EC2_PRICING,
  ADDON_PRICING,
  LABOR_ESTIMATES,
  HOURS_PER_MONTH,
  DAYS_PER_MONTH,
  WORKING_HOURS_PER_MONTH,
} from "./pricing";

function estimateInstanceCount(peakConcurrentSessions: number): number {
  const sessionsPerInstance = 15;
  return Math.max(2, Math.ceil(peakConcurrentSessions / sessionsPerInstance));
}

export function calculateEc2Cost(
  workload: WorkloadParams,
  features: FeatureFlags,
  labor: LaborParams
): ProviderCost {
  const monthlySessions =
    workload.monthlyActiveUsers *
    workload.sessionsPerUserPerDay *
    DAYS_PER_MONTH;
  const monthlyTurns = monthlySessions * workload.turnsPerSession;
  const monthlyToolCalls = monthlyTurns * workload.toolCallRatePerTurn;
  const peakConcurrent = Math.ceil(
    (workload.monthlyActiveUsers * workload.sessionsPerUserPerDay) / 24
  );
  const instanceCount = estimateInstanceCount(peakConcurrent);

  const p = EC2_PRICING;

  const instances = instanceCount * p.instance.perHour * HOURS_PER_MONTH;
  const lb =
    p.loadBalancer.perHour * HOURS_PER_MONTH +
    p.loadBalancer.perLcuHour * HOURS_PER_MONTH;
  const storage = instanceCount * 50 * p.storage.ebsPerGbMonth;
  const compute = instances + lb + storage;

  let memory = 0;
  if (features.shortTermMemory || features.sessionManagement) {
    memory += ADDON_PRICING.redis.cacheNodePerHour * HOURS_PER_MONTH;
  }
  if (features.longTermMemory) {
    memory +=
      ADDON_PRICING.opensearch.instancePerHour * HOURS_PER_MONTH +
      workload.monthlyActiveUsers * 0.05 * ADDON_PRICING.opensearch.storagePerGbMonth;
  }

  let gateway = 0;
  if (features.gateway) {
    gateway +=
      (monthlyToolCalls / 1_000_000) * ADDON_PRICING.apiGateway.perMillionRequests +
      ADDON_PRICING.lambda.perMillionRequests * (monthlyToolCalls / 1_000_000) +
      monthlyToolCalls * 0.1 * ADDON_PRICING.lambda.perGbSecond;
  }

  let observability = 0;
  if (features.observability) {
    observability +=
      ADDON_PRICING.cloudwatch.avgLogGbPerMonth *
        ADDON_PRICING.cloudwatch.logIngestionPerGb +
      ADDON_PRICING.cloudwatch.dashboardPerMonth * 3 +
      ADDON_PRICING.cloudwatch.metricsPerMonth * 50;
  }

  let security = 0;
  if (features.policyEngine) {
    security += 50;
  }

  let codeInterpreter = 0;
  if (features.codeInterpreter) {
    codeInterpreter += 1 * p.instance.perHour * HOURS_PER_MONTH;
  }

  let evaluations = 0;
  if (features.evaluations) {
    const evalCount = monthlySessions * 0.1;
    evaluations += evalCount * 0.005;
  }

  let laborDevelopment = 0;
  let laborOperations = 0;
  if (labor.includeLabor) {
    const le = LABOR_ESTIMATES;
    let totalDevMonths = 0;
    let totalOpsHours = le.baseInfraOpsHoursPerMonth * 1.5;

    const featureKeys = Object.keys(features) as (keyof FeatureFlags)[];
    for (const key of featureKeys) {
      if (features[key] && key in le) {
        const est = le[key as keyof typeof le] as {
          devMonths: number;
          opsHoursPerMonth: number;
        };
        totalDevMonths += est.devMonths;
        totalOpsHours += est.opsHoursPerMonth * 1.3;
      }
    }

    laborDevelopment =
      (totalDevMonths * labor.engineerMonthlySalary) /
      labor.amortizationMonths;
    laborOperations =
      (totalOpsHours / WORKING_HOURS_PER_MONTH) * labor.engineerMonthlySalary;
  }

  const breakdown: CostBreakdown = {
    compute,
    memory,
    gateway,
    observability,
    security,
    codeInterpreter,
    evaluations,
    laborDevelopment,
    laborOperations,
  };

  const totalMonthlyCost = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return { provider: "ec2", totalMonthlyCost, breakdown };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/ec2.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/ec2.ts __tests__/calculator/ec2.test.ts
git commit -m "feat: EC2 self-managed cost calculator with tests"
```

---

### Task 7: Hidden Costs Calculator (TDD)

**Files:**
- Create: `src/lib/calculator/hidden-costs.ts`
- Test: `__tests__/calculator/hidden-costs.test.ts`

- [ ] **Step 1: Write the failing test**

Create `__tests__/calculator/hidden-costs.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { getHiddenCostInsights } from "@/lib/calculator/hidden-costs";
import type {
  FeatureFlags,
  LaborParams,
} from "@/lib/calculator/types";

const allFeaturesOn: FeatureFlags = {
  sessionManagement: true,
  shortTermMemory: true,
  longTermMemory: true,
  gateway: true,
  observability: true,
  policyEngine: true,
  codeInterpreter: true,
  evaluations: true,
};

const laborOn: LaborParams = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

describe("getHiddenCostInsights", () => {
  it("returns an array of insight objects", () => {
    const insights = getHiddenCostInsights(allFeaturesOn, laborOn);
    expect(Array.isArray(insights)).toBe(true);
    expect(insights.length).toBeGreaterThan(0);
  });

  it("each insight has feature, monthlyCost, description_ko, description_en", () => {
    const insights = getHiddenCostInsights(allFeaturesOn, laborOn);
    for (const insight of insights) {
      expect(insight).toHaveProperty("feature");
      expect(insight).toHaveProperty("monthlyCost");
      expect(insight).toHaveProperty("descriptionKo");
      expect(insight).toHaveProperty("descriptionEn");
      expect(insight.monthlyCost).toBeGreaterThan(0);
    }
  });

  it("only returns insights for enabled features", () => {
    const minimal: FeatureFlags = {
      sessionManagement: true,
      shortTermMemory: false,
      longTermMemory: false,
      gateway: false,
      observability: false,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    };
    const insights = getHiddenCostInsights(minimal, laborOn);
    const features = insights.map((i) => i.feature);
    expect(features).toContain("sessionManagement");
    expect(features).not.toContain("longTermMemory");
  });

  it("returns empty array when labor is off", () => {
    const laborOff: LaborParams = {
      includeLabor: false,
      engineerMonthlySalary: 10000,
      amortizationMonths: 12,
    };
    const insights = getHiddenCostInsights(allFeaturesOn, laborOff);
    expect(insights.length).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/hidden-costs.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement hidden costs calculator**

Create `src/lib/calculator/hidden-costs.ts`:

```typescript
import type { FeatureFlags, LaborParams } from "./types";
import { LABOR_ESTIMATES } from "./pricing";

export interface HiddenCostInsight {
  feature: keyof FeatureFlags;
  monthlyCost: number;
  descriptionKo: string;
  descriptionEn: string;
}

const INSIGHT_DESCRIPTIONS: Record<
  keyof FeatureFlags,
  { ko: string; en: string }
> = {
  sessionManagement: {
    ko: "세션 관리를 직접 구축하려면 Redis/DynamoDB + 상태 관리 로직이 필요합니다. microVM 수준의 세션 격리는 더 복잡합니다.",
    en: "Building session management requires Redis/DynamoDB + state routing logic. MicroVM-level session isolation adds significant complexity.",
  },
  shortTermMemory: {
    ko: "턴별 컨텍스트 관리를 위한 인메모리 캐시와 직렬화 로직을 직접 구현해야 합니다.",
    en: "You need to implement in-memory caching and serialization logic for turn-by-turn context management.",
  },
  longTermMemory: {
    ko: "벡터 DB(OpenSearch/Pinecone) + 임베딩 파이프라인 + 시맨틱 검색 로직을 구축하고 운영해야 합니다.",
    en: "Requires vector DB (OpenSearch/Pinecone) + embedding pipeline + semantic search logic to build and operate.",
  },
  gateway: {
    ko: "API→MCP 변환, 도구 검색, 에러 핸들링, 재시도 로직을 포함한 커스텀 도구 오케스트레이션 레이어가 필요합니다.",
    en: "Requires a custom tool orchestration layer including API→MCP conversion, tool discovery, error handling, and retry logic.",
  },
  observability: {
    ko: "OpenTelemetry 계측, 커스텀 대시보드, 세션/트레이스/스팬 상관 분석을 직접 구성해야 합니다.",
    en: "Requires setting up OpenTelemetry instrumentation, custom dashboards, and session/trace/span correlation.",
  },
  policyEngine: {
    ko: "Cedar 기반 접근 제어 + 감사 로그를 자체 구축하면 보안 전문성이 필요합니다.",
    en: "Self-building Cedar-based access control + audit logging requires security expertise.",
  },
  codeInterpreter: {
    ko: "안전한 샌드박스 Python 실행 환경(Firecracker/gVisor)을 구축하는 것은 보안과 성능 모두 까다롭습니다.",
    en: "Building a secure sandboxed Python execution environment (Firecracker/gVisor) is challenging for both security and performance.",
  },
  evaluations: {
    ko: "에이전트 품질 자동 평가 파이프라인 + LLM-as-a-Judge 프레임워크를 직접 구현해야 합니다.",
    en: "Requires implementing an agent quality auto-evaluation pipeline + LLM-as-a-Judge framework.",
  },
};

export function getHiddenCostInsights(
  features: FeatureFlags,
  labor: LaborParams
): HiddenCostInsight[] {
  if (!labor.includeLabor) return [];

  const insights: HiddenCostInsight[] = [];

  const featureKeys = Object.keys(features) as (keyof FeatureFlags)[];
  for (const key of featureKeys) {
    if (!features[key]) continue;
    if (!(key in LABOR_ESTIMATES)) continue;

    const est = LABOR_ESTIMATES[key as keyof typeof LABOR_ESTIMATES] as {
      devMonths: number;
      opsHoursPerMonth: number;
    };

    const devCost =
      (est.devMonths * labor.engineerMonthlySalary) / labor.amortizationMonths;
    const opsCost =
      (est.opsHoursPerMonth / 160) * labor.engineerMonthlySalary;
    const monthlyCost = devCost + opsCost;

    const desc = INSIGHT_DESCRIPTIONS[key];

    insights.push({
      feature: key,
      monthlyCost,
      descriptionKo: desc.ko,
      descriptionEn: desc.en,
    });
  }

  return insights;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run __tests__/calculator/hidden-costs.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/hidden-costs.ts __tests__/calculator/hidden-costs.test.ts
git commit -m "feat: hidden cost insights calculator with i18n descriptions"
```

---

### Task 8: Unified Calculator Entry Point & Scenario Presets

**Files:**
- Create: `src/lib/calculator/index.ts`, `src/lib/presets.ts`

- [ ] **Step 1: Create unified calculator entry point**

Create `src/lib/calculator/index.ts`:

```typescript
import type {
  SimulationParams,
  SimulationResult,
  ScalingPoint,
} from "./types";
import { calculateAgentCoreCost } from "./agentcore";
import { calculateEksCost } from "./eks";
import { calculateEcsCost } from "./ecs";
import { calculateEc2Cost } from "./ec2";

export function calculateAll(params: SimulationParams): SimulationResult {
  const { workload, features, labor } = params;
  return {
    agentcore: calculateAgentCoreCost(workload, features),
    eks: calculateEksCost(workload, features, labor),
    ecs: calculateEcsCost(workload, features, labor),
    ec2: calculateEc2Cost(workload, features, labor),
  };
}

export function calculateScalingCurve(
  params: SimulationParams,
  maxUsers: number = 50000,
  points: number = 20
): ScalingPoint[] {
  const step = Math.max(1, Math.floor(maxUsers / points));
  const curve: ScalingPoint[] = [];

  for (let users = step; users <= maxUsers; users += step) {
    const p = {
      ...params,
      workload: { ...params.workload, monthlyActiveUsers: users },
    };
    const result = calculateAll(p);
    curve.push({
      users,
      agentcore: result.agentcore.totalMonthlyCost,
      eks: result.eks.totalMonthlyCost,
      ecs: result.ecs.totalMonthlyCost,
      ec2: result.ec2.totalMonthlyCost,
    });
  }

  return curve;
}

export type { SimulationParams, SimulationResult, ScalingPoint } from "./types";
export type {
  WorkloadParams,
  FeatureFlags,
  LaborParams,
  ProviderCost,
  CostBreakdown,
} from "./types";
```

- [ ] **Step 2: Create scenario presets**

Create `src/lib/presets.ts`:

```typescript
import type {
  WorkloadParams,
  FeatureFlags,
  SimulationParams,
} from "./calculator/types";

export interface ScenarioPreset {
  id: string;
  nameKo: string;
  nameEn: string;
  descriptionKo: string;
  descriptionEn: string;
  icon: string;
  workload: WorkloadParams;
  features: FeatureFlags;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "customer-support",
    nameKo: "고객 지원 챗봇",
    nameEn: "Customer Support Chatbot",
    descriptionKo: "FAQ 응답, 주문 조회 등 고객 서비스 자동화",
    descriptionEn: "Automate customer service: FAQ, order lookup, etc.",
    icon: "headphones",
    workload: {
      monthlyActiveUsers: 5000,
      sessionsPerUserPerDay: 2,
      turnsPerSession: 8,
      sessionDurationMinutes: 5,
      toolCallRatePerTurn: 0.5,
    },
    features: {
      sessionManagement: true,
      shortTermMemory: true,
      longTermMemory: false,
      gateway: true,
      observability: false,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    },
  },
  {
    id: "rag-knowledge",
    nameKo: "RAG 지식 에이전트",
    nameEn: "RAG Knowledge Agent",
    descriptionKo: "사내 문서 검색 및 답변 생성",
    descriptionEn: "Internal document search and answer generation",
    icon: "book-open",
    workload: {
      monthlyActiveUsers: 1000,
      sessionsPerUserPerDay: 5,
      turnsPerSession: 12,
      sessionDurationMinutes: 8,
      toolCallRatePerTurn: 0.6,
    },
    features: {
      sessionManagement: false,
      shortTermMemory: true,
      longTermMemory: true,
      gateway: true,
      observability: true,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    },
  },
  {
    id: "code-assistant",
    nameKo: "코드 어시스턴트",
    nameEn: "Code Assistant",
    descriptionKo: "코드 생성, 실행, 디버깅 지원",
    descriptionEn: "Code generation, execution, and debugging support",
    icon: "code",
    workload: {
      monthlyActiveUsers: 500,
      sessionsPerUserPerDay: 4,
      turnsPerSession: 20,
      sessionDurationMinutes: 30,
      toolCallRatePerTurn: 0.3,
    },
    features: {
      sessionManagement: true,
      shortTermMemory: true,
      longTermMemory: false,
      gateway: false,
      observability: false,
      policyEngine: false,
      codeInterpreter: true,
      evaluations: true,
    },
  },
  {
    id: "multi-step-workflow",
    nameKo: "멀티스텝 워크플로우",
    nameEn: "Multi-Step Workflow Agent",
    descriptionKo: "복잡한 비즈니스 프로세스 자동화",
    descriptionEn: "Complex business process automation",
    icon: "git-branch",
    workload: {
      monthlyActiveUsers: 200,
      sessionsPerUserPerDay: 2,
      turnsPerSession: 30,
      sessionDurationMinutes: 20,
      toolCallRatePerTurn: 0.8,
    },
    features: {
      sessionManagement: true,
      shortTermMemory: true,
      longTermMemory: true,
      gateway: true,
      observability: true,
      policyEngine: true,
      codeInterpreter: true,
      evaluations: true,
    },
  },
  {
    id: "devops-incident",
    nameKo: "DevOps 인시던트 대응",
    nameEn: "DevOps Incident Response",
    descriptionKo: "로그 분석, 알람 대응, 런북 자동 실행",
    descriptionEn: "Log analysis, alarm response, runbook automation",
    icon: "siren",
    workload: {
      monthlyActiveUsers: 50,
      sessionsPerUserPerDay: 3,
      turnsPerSession: 25,
      sessionDurationMinutes: 45,
      toolCallRatePerTurn: 0.7,
    },
    features: {
      sessionManagement: false,
      shortTermMemory: true,
      longTermMemory: false,
      gateway: true,
      observability: true,
      policyEngine: true,
      codeInterpreter: true,
      evaluations: false,
    },
  },
  {
    id: "data-analysis",
    nameKo: "데이터 분석 에이전트",
    nameEn: "Data Analysis Agent",
    descriptionKo: "자연어 데이터 쿼리, 시각화, 리포트 생성",
    descriptionEn: "Natural language data query, visualization, report generation",
    icon: "bar-chart-3",
    workload: {
      monthlyActiveUsers: 300,
      sessionsPerUserPerDay: 3,
      turnsPerSession: 15,
      sessionDurationMinutes: 40,
      toolCallRatePerTurn: 0.4,
    },
    features: {
      sessionManagement: false,
      shortTermMemory: true,
      longTermMemory: true,
      gateway: false,
      observability: false,
      policyEngine: false,
      codeInterpreter: true,
      evaluations: true,
    },
  },
  {
    id: "sales-marketing",
    nameKo: "영업/마케팅 에이전트",
    nameEn: "Sales & Marketing Agent",
    descriptionKo: "리드 분석, CRM 연동, 개인화 콘텐츠 생성",
    descriptionEn: "Lead analysis, CRM integration, personalized content generation",
    icon: "megaphone",
    workload: {
      monthlyActiveUsers: 2000,
      sessionsPerUserPerDay: 2,
      turnsPerSession: 10,
      sessionDurationMinutes: 8,
      toolCallRatePerTurn: 0.5,
    },
    features: {
      sessionManagement: true,
      shortTermMemory: true,
      longTermMemory: true,
      gateway: true,
      observability: false,
      policyEngine: false,
      codeInterpreter: false,
      evaluations: false,
    },
  },
  {
    id: "security-compliance",
    nameKo: "보안 컴플라이언스",
    nameEn: "Security & Compliance Agent",
    descriptionKo: "보안 이벤트 분석, 컴플라이언스 체크 자동화",
    descriptionEn: "Security event analysis, compliance check automation",
    icon: "shield-check",
    workload: {
      monthlyActiveUsers: 100,
      sessionsPerUserPerDay: 5,
      turnsPerSession: 12,
      sessionDurationMinutes: 15,
      toolCallRatePerTurn: 0.6,
    },
    features: {
      sessionManagement: false,
      shortTermMemory: true,
      longTermMemory: false,
      gateway: true,
      observability: true,
      policyEngine: true,
      codeInterpreter: false,
      evaluations: false,
    },
  },
];

export const DEFAULT_LABOR: SimulationParams["labor"] = {
  includeLabor: true,
  engineerMonthlySalary: 10000,
  amortizationMonths: 12,
};

export function getPresetById(id: string): ScenarioPreset | undefined {
  return SCENARIO_PRESETS.find((p) => p.id === id);
}
```

- [ ] **Step 3: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/lib/calculator/index.ts src/lib/presets.ts
git commit -m "feat: unified calculator entry point and 8 scenario presets"
```

---

### Task 9: i18n Setup

**Files:**
- Create: `messages/ko.json`, `messages/en.json`, `src/i18n/request.ts`, `src/i18n/routing.ts`, `middleware.ts`
- Modify: `next.config.ts`

- [ ] **Step 1: Create Korean translation file**

Create `messages/ko.json`:

```json
{
  "common": {
    "title": "AgentCore TCO 비교 도구",
    "subtitle": "AWS AgentCore vs Self-Managed 비용 시뮬레이터",
    "startWizard": "시뮬레이션 시작",
    "share": "공유",
    "copied": "링크가 복사되었습니다",
    "monthly": "월",
    "perMonth": "/월",
    "savings": "절감",
    "moreExpensive": "추가 비용"
  },
  "wizard": {
    "step1Title": "시나리오 선택",
    "step1Desc": "AI 에이전트 사용 사례를 선택하세요",
    "step2Title": "워크로드 설정",
    "step2Desc": "예상 사용량을 설정하세요",
    "step3Title": "기능 선택",
    "step3Desc": "필요한 AgentCore 기능을 선택하세요",
    "next": "다음",
    "prev": "이전",
    "viewDashboard": "결과 보기",
    "custom": "커스텀",
    "customDesc": "직접 설정하기"
  },
  "params": {
    "monthlyActiveUsers": "월간 활성 사용자",
    "sessionsPerDay": "사용자당 일일 세션 수",
    "turnsPerSession": "세션당 대화 턴 수",
    "sessionDuration": "세션 평균 지속 시간 (분)",
    "toolCallRate": "턴당 도구 호출 비율",
    "includeLabor": "인건비 포함",
    "engineerSalary": "엔지니어 월급 ($)",
    "amortizationMonths": "상각 기간 (개월)"
  },
  "features": {
    "sessionManagement": "세션 관리",
    "shortTermMemory": "단기 메모리",
    "longTermMemory": "장기 메모리",
    "gateway": "도구 오케스트레이션 (Gateway)",
    "observability": "관측성",
    "policyEngine": "정책 엔진",
    "codeInterpreter": "코드 인터프리터",
    "evaluations": "평가"
  },
  "dashboard": {
    "costSummary": "월간 비용 요약",
    "costBreakdown": "비용 구성 분해",
    "scalingCurve": "스케일링 곡선",
    "hiddenCosts": "숨은 비용 하이라이트",
    "backToWizard": "설정으로 돌아가기",
    "compute": "컴퓨팅",
    "memory": "메모리/DB",
    "gateway": "Gateway",
    "observability": "관측성",
    "security": "보안",
    "codeInterpreter": "코드 인터프리터",
    "evaluations": "평가",
    "laborDev": "개발 인건비",
    "laborOps": "운영 인건비",
    "vsAgentCore": "AgentCore 대비"
  },
  "providers": {
    "agentcore": "AgentCore",
    "eks": "EKS",
    "ecs": "ECS",
    "ec2": "EC2"
  }
}
```

- [ ] **Step 2: Create English translation file**

Create `messages/en.json`:

```json
{
  "common": {
    "title": "AgentCore TCO Comparison Tool",
    "subtitle": "AWS AgentCore vs Self-Managed Cost Simulator",
    "startWizard": "Start Simulation",
    "share": "Share",
    "copied": "Link copied",
    "monthly": "mo",
    "perMonth": "/mo",
    "savings": "savings",
    "moreExpensive": "more expensive"
  },
  "wizard": {
    "step1Title": "Select Scenario",
    "step1Desc": "Choose your AI agent use case",
    "step2Title": "Workload Settings",
    "step2Desc": "Configure expected usage",
    "step3Title": "Feature Selection",
    "step3Desc": "Select required AgentCore features",
    "next": "Next",
    "prev": "Back",
    "viewDashboard": "View Results",
    "custom": "Custom",
    "customDesc": "Configure manually"
  },
  "params": {
    "monthlyActiveUsers": "Monthly Active Users",
    "sessionsPerDay": "Sessions per User per Day",
    "turnsPerSession": "Turns per Session",
    "sessionDuration": "Avg Session Duration (min)",
    "toolCallRate": "Tool Call Rate per Turn",
    "includeLabor": "Include Labor Costs",
    "engineerSalary": "Engineer Monthly Salary ($)",
    "amortizationMonths": "Amortization Period (months)"
  },
  "features": {
    "sessionManagement": "Session Management",
    "shortTermMemory": "Short-term Memory",
    "longTermMemory": "Long-term Memory",
    "gateway": "Tool Orchestration (Gateway)",
    "observability": "Observability",
    "policyEngine": "Policy Engine",
    "codeInterpreter": "Code Interpreter",
    "evaluations": "Evaluations"
  },
  "dashboard": {
    "costSummary": "Monthly Cost Summary",
    "costBreakdown": "Cost Breakdown",
    "scalingCurve": "Scaling Curve",
    "hiddenCosts": "Hidden Cost Highlights",
    "backToWizard": "Back to Settings",
    "compute": "Compute",
    "memory": "Memory/DB",
    "gateway": "Gateway",
    "observability": "Observability",
    "security": "Security",
    "codeInterpreter": "Code Interpreter",
    "evaluations": "Evaluations",
    "laborDev": "Dev Labor",
    "laborOps": "Ops Labor",
    "vsAgentCore": "vs AgentCore"
  },
  "providers": {
    "agentcore": "AgentCore",
    "eks": "EKS",
    "ecs": "ECS",
    "ec2": "EC2"
  }
}
```

- [ ] **Step 3: Create next-intl routing config**

Create `src/i18n/routing.ts`:

```typescript
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ko", "en"],
  defaultLocale: "ko",
});
```

- [ ] **Step 4: Create next-intl request config**

Create `src/i18n/request.ts`:

```typescript
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !routing.locales.includes(locale as "ko" | "en")) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
```

- [ ] **Step 5: Create middleware for locale routing**

Create `middleware.ts`:

```typescript
import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
```

- [ ] **Step 6: Update next.config.ts for next-intl**

Replace `next.config.ts`:

```typescript
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig = {};

export default withNextIntl(nextConfig);
```

- [ ] **Step 7: Create locale layout**

Create `src/app/[locale]/layout.tsx`:

```tsx
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "ko" | "en")) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
```

- [ ] **Step 8: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add messages/ src/i18n/ middleware.ts next.config.ts src/app/\[locale\]/layout.tsx
git commit -m "feat: i18n setup with next-intl (Korean/English)"
```

---

### Task 10: Zustand Store with URL Sync

**Files:**
- Create: `src/store/simulation.ts`

- [ ] **Step 1: Create simulation store**

Create `src/store/simulation.ts`:

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/store/simulation.ts
git commit -m "feat: Zustand simulation store with URL encoding"
```

---

### Task 11: Landing Page

**Files:**
- Create: `src/app/[locale]/page.tsx`
- Create: `src/components/layout/Header.tsx`, `src/components/layout/LocaleSwitcher.tsx`

- [ ] **Step 1: Create LocaleSwitcher component**

Create `src/components/layout/LocaleSwitcher.tsx`:

```tsx
"use client";

import { useLocale } from "next-intl";
import { useRouter, usePathname } from "next/navigation";

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function switchLocale() {
    const newLocale = locale === "ko" ? "en" : "ko";
    const newPath = pathname.replace(`/${locale}`, `/${newLocale}`);
    router.push(newPath);
  }

  return (
    <button
      onClick={switchLocale}
      className="px-3 py-1.5 text-sm font-medium rounded-md border border-stone-300 hover:bg-stone-100 transition-colors"
    >
      {locale === "ko" ? "EN" : "KR"}
    </button>
  );
}
```

- [ ] **Step 2: Create Header component**

Create `src/components/layout/Header.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function Header() {
  const t = useTranslations("common");

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-stone-900">{t("title")}</h1>
        <LocaleSwitcher />
      </div>
    </header>
  );
}
```

- [ ] **Step 3: Create landing page**

Replace `src/app/[locale]/page.tsx`:

```tsx
import { useTranslations } from "next-intl";
import { Link } from "next/navigation";
import { Header } from "@/components/layout/Header";

export default function LandingPage() {
  const t = useTranslations();

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <main className="max-w-4xl mx-auto px-6 pt-24 pb-16 text-center">
        <h2 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
          {t("common.title")}
        </h2>
        <p className="mt-4 text-lg text-stone-600">{t("common.subtitle")}</p>
        <div className="mt-10">
          <a
            href="wizard"
            className="inline-flex items-center px-6 py-3 text-base font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 transition-colors"
          >
            {t("common.startWizard")}
          </a>
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Verify dev server renders landing page**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm run dev &
sleep 5
curl -s http://localhost:3000/ko | grep -o "AgentCore"
kill %1
```

Expected: "AgentCore" found in output.

- [ ] **Step 5: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/app/\[locale\]/page.tsx src/components/layout/
git commit -m "feat: landing page with header and locale switcher"
```

---

### Task 12: Wizard UI (3 Steps)

**Files:**
- Create: `src/app/[locale]/wizard/page.tsx`, `src/components/wizard/ScenarioSelector.tsx`, `src/components/wizard/WorkloadConfig.tsx`, `src/components/wizard/FeatureToggle.tsx`

- [ ] **Step 1: Create ScenarioSelector component**

Create `src/components/wizard/ScenarioSelector.tsx`:

```tsx
"use client";

import { useTranslations, useLocale } from "next-intl";
import { SCENARIO_PRESETS } from "@/lib/presets";
import { useSimulationStore } from "@/store/simulation";
import * as Icons from "lucide-react";

export function ScenarioSelector() {
  const t = useTranslations();
  const locale = useLocale();
  const { scenarioId, setScenarioId, loadPreset } = useSimulationStore();

  function selectScenario(id: string) {
    const preset = SCENARIO_PRESETS.find((p) => p.id === id);
    if (preset) {
      setScenarioId(id);
      loadPreset(preset.workload, preset.features);
    }
  }

  function selectCustom() {
    setScenarioId("custom");
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {SCENARIO_PRESETS.map((preset) => {
        const IconComponent =
          (Icons as Record<string, React.ComponentType<{ className?: string }>>)[
            preset.icon
              .split("-")
              .map((s, i) =>
                i === 0
                  ? s.charAt(0).toUpperCase() + s.slice(1)
                  : s.charAt(0).toUpperCase() + s.slice(1)
              )
              .join("")
          ] || Icons.Box;

        return (
          <button
            key={preset.id}
            onClick={() => selectScenario(preset.id)}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              scenarioId === preset.id
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-200 bg-white hover:border-stone-400"
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <IconComponent className="w-5 h-5" />
              <span className="font-semibold">
                {locale === "ko" ? preset.nameKo : preset.nameEn}
              </span>
            </div>
            <p
              className={`text-sm ${
                scenarioId === preset.id ? "text-stone-300" : "text-stone-500"
              }`}
            >
              {locale === "ko" ? preset.descriptionKo : preset.descriptionEn}
            </p>
          </button>
        );
      })}
      <button
        onClick={selectCustom}
        className={`p-4 rounded-xl border-2 border-dashed text-left transition-all ${
          scenarioId === "custom"
            ? "border-stone-900 bg-stone-50"
            : "border-stone-300 hover:border-stone-400"
        }`}
      >
        <div className="flex items-center gap-3 mb-2">
          <Icons.Settings className="w-5 h-5" />
          <span className="font-semibold">{t("wizard.custom")}</span>
        </div>
        <p className="text-sm text-stone-500">{t("wizard.customDesc")}</p>
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Create WorkloadConfig component**

Create `src/components/wizard/WorkloadConfig.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (v: number) => string;
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => v.toLocaleString(),
}: SliderFieldProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium text-stone-700">{label}</Label>
        <span className="text-sm font-mono font-semibold text-stone-900">
          {format(value)}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
        className="w-full"
      />
    </div>
  );
}

export function WorkloadConfig() {
  const t = useTranslations("params");
  const { workload, setWorkload } = useSimulationStore();

  return (
    <div className="space-y-6 max-w-lg">
      <SliderField
        label={t("monthlyActiveUsers")}
        value={workload.monthlyActiveUsers}
        min={10}
        max={100000}
        step={10}
        onChange={(v) => setWorkload({ monthlyActiveUsers: v })}
      />
      <SliderField
        label={t("sessionsPerDay")}
        value={workload.sessionsPerUserPerDay}
        min={1}
        max={20}
        step={1}
        onChange={(v) => setWorkload({ sessionsPerUserPerDay: v })}
      />
      <SliderField
        label={t("turnsPerSession")}
        value={workload.turnsPerSession}
        min={1}
        max={50}
        step={1}
        onChange={(v) => setWorkload({ turnsPerSession: v })}
      />
      <SliderField
        label={t("sessionDuration")}
        value={workload.sessionDurationMinutes}
        min={1}
        max={120}
        step={1}
        onChange={(v) => setWorkload({ sessionDurationMinutes: v })}
      />
      <SliderField
        label={t("toolCallRate")}
        value={workload.toolCallRatePerTurn}
        min={0}
        max={1}
        step={0.05}
        onChange={(v) => setWorkload({ toolCallRatePerTurn: v })}
        format={(v) => `${(v * 100).toFixed(0)}%`}
      />
    </div>
  );
}
```

- [ ] **Step 3: Create FeatureToggle component**

Create `src/components/wizard/FeatureToggle.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { FeatureFlags } from "@/lib/calculator/types";

const FEATURE_KEYS: (keyof FeatureFlags)[] = [
  "sessionManagement",
  "shortTermMemory",
  "longTermMemory",
  "gateway",
  "observability",
  "policyEngine",
  "codeInterpreter",
  "evaluations",
];

export function FeatureToggle() {
  const t = useTranslations("features");
  const { features, setFeatures } = useSimulationStore();

  return (
    <div className="space-y-4 max-w-lg">
      {FEATURE_KEYS.map((key) => (
        <div key={key} className="flex items-center justify-between py-2">
          <Label htmlFor={key} className="text-sm font-medium text-stone-700">
            {t(key)}
          </Label>
          <Switch
            id={key}
            checked={features[key]}
            onCheckedChange={(checked) => setFeatures({ [key]: checked })}
          />
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Create wizard page with step navigation**

Create `src/app/[locale]/wizard/page.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useSimulationStore } from "@/store/simulation";
import { Header } from "@/components/layout/Header";
import { ScenarioSelector } from "@/components/wizard/ScenarioSelector";
import { WorkloadConfig } from "@/components/wizard/WorkloadConfig";
import { FeatureToggle } from "@/components/wizard/FeatureToggle";

export default function WizardPage() {
  const t = useTranslations("wizard");
  const router = useRouter();
  const { wizardStep, setWizardStep, scenarioId } = useSimulationStore();

  const steps = [
    { title: t("step1Title"), desc: t("step1Desc") },
    { title: t("step2Title"), desc: t("step2Desc") },
    { title: t("step3Title"), desc: t("step3Desc") },
  ];

  function handleNext() {
    if (wizardStep < 3) {
      setWizardStep(wizardStep + 1);
    } else {
      router.push("dashboard");
    }
  }

  function handlePrev() {
    if (wizardStep > 1) {
      setWizardStep(wizardStep - 1);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <main className="max-w-3xl mx-auto px-6 py-10">
        {/* Progress bar */}
        <div className="flex items-center gap-2 mb-8">
          {steps.map((step, i) => (
            <div key={i} className="flex-1">
              <div
                className={`h-1.5 rounded-full ${
                  i + 1 <= wizardStep ? "bg-stone-900" : "bg-stone-200"
                }`}
              />
              <p
                className={`mt-2 text-xs ${
                  i + 1 === wizardStep
                    ? "text-stone-900 font-semibold"
                    : "text-stone-400"
                }`}
              >
                {step.title}
              </p>
            </div>
          ))}
        </div>

        {/* Step title */}
        <h2 className="text-2xl font-bold text-stone-900 mb-2">
          {steps[wizardStep - 1].title}
        </h2>
        <p className="text-stone-500 mb-8">{steps[wizardStep - 1].desc}</p>

        {/* Step content */}
        {wizardStep === 1 && <ScenarioSelector />}
        {wizardStep === 2 && <WorkloadConfig />}
        {wizardStep === 3 && <FeatureToggle />}

        {/* Navigation */}
        <div className="flex justify-between mt-10">
          <button
            onClick={handlePrev}
            disabled={wizardStep === 1}
            className="px-5 py-2.5 text-sm font-medium rounded-lg border border-stone-300 hover:bg-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            {t("prev")}
          </button>
          <button
            onClick={handleNext}
            disabled={wizardStep === 1 && !scenarioId}
            className="px-5 py-2.5 text-sm font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            {wizardStep === 3 ? t("viewDashboard") : t("next")}
          </button>
        </div>
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Verify wizard renders in browser**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm run dev &
sleep 5
curl -s http://localhost:3000/ko/wizard | grep -o "시나리오"
kill %1
```

Expected: "시나리오" found.

- [ ] **Step 6: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/app/\[locale\]/wizard/ src/components/wizard/
git commit -m "feat: 3-step wizard UI (scenario, workload, features)"
```

---

### Task 13: Dashboard - Cost Summary Cards

**Files:**
- Create: `src/components/dashboard/CostSummaryCards.tsx`

- [ ] **Step 1: Create CostSummaryCards component**

Create `src/components/dashboard/CostSummaryCards.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import type { SimulationResult } from "@/lib/calculator";

interface CostSummaryCardsProps {
  result: SimulationResult;
}

function AnimatedNumber({ value }: { value: number }) {
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="font-mono"
    >
      ${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
    </motion.span>
  );
}

export function CostSummaryCards({ result }: CostSummaryCardsProps) {
  const t = useTranslations();
  const providers = [
    { key: "agentcore" as const, color: "bg-emerald-50 border-emerald-200" },
    { key: "eks" as const, color: "bg-white border-stone-200" },
    { key: "ecs" as const, color: "bg-white border-stone-200" },
    { key: "ec2" as const, color: "bg-white border-stone-200" },
  ];

  const agentCoreCost = result.agentcore.totalMonthlyCost;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {providers.map(({ key, color }) => {
        const cost = result[key].totalMonthlyCost;
        const diff = cost - agentCoreCost;
        const diffPercent =
          agentCoreCost > 0 ? ((diff / agentCoreCost) * 100).toFixed(0) : "0";
        const isBaseline = key === "agentcore";

        return (
          <div
            key={key}
            className={`p-4 rounded-xl border-2 ${color} transition-all`}
          >
            <p className="text-sm font-medium text-stone-500">
              {t(`providers.${key}`)}
            </p>
            <p className="text-2xl font-bold mt-1">
              <AnimatedNumber value={cost} />
              <span className="text-sm font-normal text-stone-400">
                {t("common.perMonth")}
              </span>
            </p>
            {!isBaseline && (
              <p
                className={`text-xs mt-1 ${
                  diff > 0 ? "text-red-500" : "text-emerald-600"
                }`}
              >
                {diff > 0 ? "+" : ""}
                {diffPercent}% {t("dashboard.vsAgentCore")}
              </p>
            )}
            {isBaseline && (
              <p className="text-xs mt-1 text-emerald-600 font-medium">
                Managed Service
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/components/dashboard/CostSummaryCards.tsx
git commit -m "feat: cost summary cards with animated numbers"
```

---

### Task 14: Dashboard - Parameter Panel

**Files:**
- Create: `src/components/dashboard/ParameterPanel.tsx`

- [ ] **Step 1: Create ParameterPanel component**

Create `src/components/dashboard/ParameterPanel.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import type { FeatureFlags } from "@/lib/calculator/types";

const FEATURE_KEYS: (keyof FeatureFlags)[] = [
  "sessionManagement",
  "shortTermMemory",
  "longTermMemory",
  "gateway",
  "observability",
  "policyEngine",
  "codeInterpreter",
  "evaluations",
];

interface MiniSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}

function MiniSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => v.toLocaleString(),
}: MiniSliderProps) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-stone-500">{label}</span>
        <span className="font-mono font-semibold text-stone-800">
          {format(value)}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
      />
    </div>
  );
}

export function ParameterPanel() {
  const t = useTranslations();
  const { workload, setWorkload, features, setFeatures, labor, setLabor } =
    useSimulationStore();

  return (
    <aside className="space-y-5 p-4 bg-white rounded-xl border border-stone-200 overflow-y-auto max-h-[calc(100vh-8rem)]">
      <h3 className="text-sm font-semibold text-stone-900">
        {t("wizard.step2Title")}
      </h3>

      <div className="space-y-4">
        <MiniSlider
          label={t("params.monthlyActiveUsers")}
          value={workload.monthlyActiveUsers}
          min={10}
          max={100000}
          step={10}
          onChange={(v) => setWorkload({ monthlyActiveUsers: v })}
        />
        <MiniSlider
          label={t("params.sessionsPerDay")}
          value={workload.sessionsPerUserPerDay}
          min={1}
          max={20}
          step={1}
          onChange={(v) => setWorkload({ sessionsPerUserPerDay: v })}
        />
        <MiniSlider
          label={t("params.turnsPerSession")}
          value={workload.turnsPerSession}
          min={1}
          max={50}
          step={1}
          onChange={(v) => setWorkload({ turnsPerSession: v })}
        />
        <MiniSlider
          label={t("params.sessionDuration")}
          value={workload.sessionDurationMinutes}
          min={1}
          max={120}
          step={1}
          onChange={(v) => setWorkload({ sessionDurationMinutes: v })}
        />
        <MiniSlider
          label={t("params.toolCallRate")}
          value={workload.toolCallRatePerTurn}
          min={0}
          max={1}
          step={0.05}
          onChange={(v) => setWorkload({ toolCallRatePerTurn: v })}
          format={(v) => `${(v * 100).toFixed(0)}%`}
        />
      </div>

      <Separator />

      <h3 className="text-sm font-semibold text-stone-900">
        {t("wizard.step3Title")}
      </h3>

      <div className="space-y-3">
        {FEATURE_KEYS.map((key) => (
          <div key={key} className="flex items-center justify-between">
            <Label htmlFor={`panel-${key}`} className="text-xs text-stone-600">
              {t(`features.${key}`)}
            </Label>
            <Switch
              id={`panel-${key}`}
              checked={features[key]}
              onCheckedChange={(checked) => setFeatures({ [key]: checked })}
            />
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="labor-toggle" className="text-xs font-semibold text-stone-900">
            {t("params.includeLabor")}
          </Label>
          <Switch
            id="labor-toggle"
            checked={labor.includeLabor}
            onCheckedChange={(checked) => setLabor({ includeLabor: checked })}
          />
        </div>
        {labor.includeLabor && (
          <>
            <MiniSlider
              label={t("params.engineerSalary")}
              value={labor.engineerMonthlySalary}
              min={3000}
              max={30000}
              step={500}
              onChange={(v) => setLabor({ engineerMonthlySalary: v })}
              format={(v) => `$${v.toLocaleString()}`}
            />
            <MiniSlider
              label={t("params.amortizationMonths")}
              value={labor.amortizationMonths}
              min={6}
              max={36}
              step={1}
              onChange={(v) => setLabor({ amortizationMonths: v })}
              format={(v) => `${v}mo`}
            />
          </>
        )}
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/components/dashboard/ParameterPanel.tsx
git commit -m "feat: dashboard parameter panel with sliders and toggles"
```

---

### Task 15: Dashboard - Cost Breakdown Chart

**Files:**
- Create: `src/components/dashboard/CostBreakdownChart.tsx`

- [ ] **Step 1: Create CostBreakdownChart component**

Create `src/components/dashboard/CostBreakdownChart.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { SimulationResult } from "@/lib/calculator";

interface CostBreakdownChartProps {
  result: SimulationResult;
}

const COLORS = {
  compute: "#57534e",
  memory: "#0284c7",
  gateway: "#7c3aed",
  observability: "#059669",
  security: "#dc2626",
  codeInterpreter: "#d97706",
  evaluations: "#db2777",
  laborDev: "#94a3b8",
  laborOps: "#cbd5e1",
};

export function CostBreakdownChart({ result }: CostBreakdownChartProps) {
  const t = useTranslations("dashboard");

  const data = (["agentcore", "eks", "ecs", "ec2"] as const).map((key) => {
    const b = result[key].breakdown;
    return {
      name: key.toUpperCase() === "AGENTCORE" ? "AgentCore" : key.toUpperCase(),
      [t("compute")]: Math.round(b.compute),
      [t("memory")]: Math.round(b.memory),
      [t("gateway")]: Math.round(b.gateway),
      [t("observability")]: Math.round(b.observability),
      [t("security")]: Math.round(b.security),
      [t("codeInterpreter")]: Math.round(b.codeInterpreter),
      [t("evaluations")]: Math.round(b.evaluations),
      [t("laborDev")]: Math.round(b.laborDevelopment),
      [t("laborOps")]: Math.round(b.laborOperations),
    };
  });

  const categories = [
    { key: t("compute"), color: COLORS.compute },
    { key: t("memory"), color: COLORS.memory },
    { key: t("gateway"), color: COLORS.gateway },
    { key: t("observability"), color: COLORS.observability },
    { key: t("security"), color: COLORS.security },
    { key: t("codeInterpreter"), color: COLORS.codeInterpreter },
    { key: t("evaluations"), color: COLORS.evaluations },
    { key: t("laborDev"), color: COLORS.laborDev },
    { key: t("laborOps"), color: COLORS.laborOps },
  ];

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <h3 className="text-sm font-semibold text-stone-900 mb-4">
        {t("costBreakdown")}
      </h3>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <XAxis
            type="number"
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            fontSize={11}
          />
          <YAxis type="category" dataKey="name" fontSize={12} width={80} />
          <Tooltip
            formatter={(value: number) =>
              `$${value.toLocaleString()}`
            }
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {categories.map(({ key, color }) => (
            <Bar
              key={key}
              dataKey={key}
              stackId="cost"
              fill={color}
              radius={0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/components/dashboard/CostBreakdownChart.tsx
git commit -m "feat: stacked bar cost breakdown chart"
```

---

### Task 16: Dashboard - Scaling Curve

**Files:**
- Create: `src/components/dashboard/ScalingCurve.tsx`

- [ ] **Step 1: Create ScalingCurve component**

Create `src/components/dashboard/ScalingCurve.tsx`:

```tsx
"use client";

import { useTranslations } from "next-intl";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { ScalingPoint } from "@/lib/calculator";

interface ScalingCurveProps {
  data: ScalingPoint[];
}

const LINE_COLORS = {
  agentcore: "#059669",
  eks: "#0284c7",
  ecs: "#7c3aed",
  ec2: "#dc2626",
};

export function ScalingCurve({ data }: ScalingCurveProps) {
  const t = useTranslations();

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4">
      <h3 className="text-sm font-semibold text-stone-900 mb-4">
        {t("dashboard.scalingCurve")}
      </h3>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
          <XAxis
            dataKey="users"
            tickFormatter={(v) =>
              v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v
            }
            fontSize={11}
            label={{
              value: t("params.monthlyActiveUsers"),
              position: "insideBottom",
              offset: -5,
              fontSize: 11,
            }}
          />
          <YAxis
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            fontSize={11}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
              name,
            ]}
            labelFormatter={(label) =>
              `${Number(label).toLocaleString()} users`
            }
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {(
            Object.entries(LINE_COLORS) as [
              keyof typeof LINE_COLORS,
              string,
            ][]
          ).map(([key, color]) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              name={t(`providers.${key}`)}
              stroke={color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/components/dashboard/ScalingCurve.tsx
git commit -m "feat: scaling curve line chart"
```

---

### Task 17: Dashboard - Hidden Cost Highlight

**Files:**
- Create: `src/components/dashboard/HiddenCostHighlight.tsx`

- [ ] **Step 1: Create HiddenCostHighlight component**

Create `src/components/dashboard/HiddenCostHighlight.tsx`:

```tsx
"use client";

import { useTranslations, useLocale } from "next-intl";
import { AlertTriangle } from "lucide-react";
import type { HiddenCostInsight } from "@/lib/calculator/hidden-costs";

interface HiddenCostHighlightProps {
  insights: HiddenCostInsight[];
}

export function HiddenCostHighlight({ insights }: HiddenCostHighlightProps) {
  const t = useTranslations();
  const locale = useLocale();

  if (insights.length === 0) return null;

  const totalHidden = insights.reduce((sum, i) => sum + i.monthlyCost, 0);

  return (
    <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle className="w-4 h-4 text-amber-600" />
        <h3 className="text-sm font-semibold text-amber-900">
          {t("dashboard.hiddenCosts")}
        </h3>
        <span className="ml-auto text-sm font-mono font-semibold text-amber-700">
          +${totalHidden.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          {t("common.perMonth")}
        </span>
      </div>
      <div className="space-y-3">
        {insights.map((insight) => (
          <div
            key={insight.feature}
            className="flex items-start gap-3 text-sm"
          >
            <span className="font-mono text-amber-700 whitespace-nowrap">
              +${insight.monthlyCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
            <div>
              <span className="font-medium text-amber-900">
                {t(`features.${insight.feature}`)}
              </span>
              <p className="text-amber-700 text-xs mt-0.5">
                {locale === "ko"
                  ? insight.descriptionKo
                  : insight.descriptionEn}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/components/dashboard/HiddenCostHighlight.tsx
git commit -m "feat: hidden cost highlight with i18n descriptions"
```

---

### Task 18: Dashboard Page Assembly

**Files:**
- Create: `src/app/[locale]/dashboard/page.tsx`

- [ ] **Step 1: Create dashboard page wiring all components**

Create `src/app/[locale]/dashboard/page.tsx`:

```tsx
"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { calculateAll, calculateScalingCurve } from "@/lib/calculator";
import { getHiddenCostInsights } from "@/lib/calculator/hidden-costs";
import { Header } from "@/components/layout/Header";
import { ParameterPanel } from "@/components/dashboard/ParameterPanel";
import { CostSummaryCards } from "@/components/dashboard/CostSummaryCards";
import { CostBreakdownChart } from "@/components/dashboard/CostBreakdownChart";
import { ScalingCurve } from "@/components/dashboard/ScalingCurve";
import { HiddenCostHighlight } from "@/components/dashboard/HiddenCostHighlight";
import { Share2, ArrowLeft } from "lucide-react";
import { encodeParamsToURL } from "@/store/simulation";

export default function DashboardPage() {
  const t = useTranslations();
  const store = useSimulationStore();
  const params = store.getSimulationParams();

  const result = useMemo(() => calculateAll(params), [params]);

  const scalingData = useMemo(
    () => calculateScalingCurve(params),
    [params]
  );

  const hiddenInsights = useMemo(
    () => getHiddenCostInsights(params.features, params.labor),
    [params.features, params.labor]
  );

  function handleShare() {
    const encoded = encodeParamsToURL(params);
    const url = `${window.location.origin}${window.location.pathname}?config=${encoded}`;
    navigator.clipboard.writeText(url);
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <a
            href="wizard"
            className="flex items-center gap-1 text-sm text-stone-500 hover:text-stone-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("dashboard.backToWizard")}
          </a>
          <button
            onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 hover:bg-stone-100 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            {t("common.share")}
          </button>
        </div>

        {/* Bento grid layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          {/* Left sidebar */}
          <ParameterPanel />

          {/* Main content */}
          <div className="space-y-6">
            <CostSummaryCards result={result} />
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <CostBreakdownChart result={result} />
              <ScalingCurve data={scalingData} />
            </div>
            <HiddenCostHighlight insights={hiddenInsights} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify dashboard page renders**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm run dev &
sleep 5
curl -s http://localhost:3000/ko/dashboard | grep -o "dashboard"
kill %1
```

Expected: dashboard-related content found.

- [ ] **Step 3: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/app/\[locale\]/dashboard/page.tsx
git commit -m "feat: dashboard page with bento grid layout"
```

---

### Task 19: URL Config Restore & Share

**Files:**
- Modify: `src/app/[locale]/dashboard/page.tsx`

- [ ] **Step 1: Add URL config restoration to dashboard page**

Add the following `useEffect` inside `DashboardPage`, after the `const store = useSimulationStore();` line:

```tsx
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { decodeParamsFromURL } from "@/store/simulation";

// Inside the component, after store declaration:
const searchParams = useSearchParams();

useEffect(() => {
  const config = searchParams.get("config");
  if (config) {
    const decoded = decodeParamsFromURL(config);
    if (decoded) {
      store.setWorkload(decoded.workload);
      store.setFeatures(decoded.features);
      store.setLabor(decoded.labor);
    }
  }
}, []);
```

- [ ] **Step 2: Commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add src/app/\[locale\]/dashboard/page.tsx
git commit -m "feat: restore simulation config from shared URL"
```

---

### Task 20: Run All Tests & Final Build Check

**Files:** None (verification only)

- [ ] **Step 1: Run all tests**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx vitest run
```

Expected: All tests PASS (agentcore: 8, eks: 6, ecs: 4, ec2: 4, hidden-costs: 4 = 26 tests).

- [ ] **Step 2: Run TypeScript type check**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npx tsc --noEmit
```

Expected: No type errors.

- [ ] **Step 3: Run production build**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm run build
```

Expected: Build succeeds.

- [ ] **Step 4: Start dev server and verify full flow in browser**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
npm run dev
```

Manually verify:
1. `/ko` — Landing page renders in Korean
2. `/en` — Landing page renders in English
3. `/ko/wizard` — Wizard step 1: scenario cards display
4. Select a scenario → Step 2: sliders work
5. Step 3: feature toggles work
6. "View Results" → Dashboard renders with charts
7. Adjust sliders on dashboard → charts update in real-time
8. Toggle labor on/off → costs recalculate
9. Share button → URL copies to clipboard

- [ ] **Step 5: Final commit**

```bash
cd /home/ec2-user/workspace/compare-eks-agentruntime
git add -A
git commit -m "chore: Phase 1 MVP complete - cost simulator with wizard, dashboard, i18n"
```
