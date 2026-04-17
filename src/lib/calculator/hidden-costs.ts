import type { FeatureFlags, LaborParams } from "./types";
import { LABOR_ESTIMATES, KRW_PER_USD } from "./pricing";

export interface HiddenCostInsight {
  feature: keyof FeatureFlags;
  monthlyCost: number;
  descriptionKo: string;
  descriptionEn: string;
}

const INSIGHT_DESCRIPTIONS: Record<keyof FeatureFlags, { ko: string; en: string }> = {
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

    const salaryUsd = (labor.engineerMonthlySalary * 10000) / KRW_PER_USD;
    const devCost =
      (est.devMonths * salaryUsd) / labor.amortizationMonths;
    const opsCost =
      (est.opsHoursPerMonth / 160) * salaryUsd;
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
