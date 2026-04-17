import type { WorkloadParams, FeatureFlags, SimulationParams } from "./calculator/types";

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
    workload: { monthlyActiveUsers: 5000, sessionsPerUserPerDay: 2, turnsPerSession: 8, sessionDurationMinutes: 5, toolCallRatePerTurn: 0.5 },
    features: { sessionManagement: true, shortTermMemory: true, longTermMemory: false, gateway: true, observability: false, policyEngine: false, codeInterpreter: false, evaluations: false },
  },
  {
    id: "rag-knowledge",
    nameKo: "RAG 지식 에이전트",
    nameEn: "RAG Knowledge Agent",
    descriptionKo: "사내 문서 검색 및 답변 생성",
    descriptionEn: "Internal document search and answer generation",
    icon: "book-open",
    workload: { monthlyActiveUsers: 1000, sessionsPerUserPerDay: 5, turnsPerSession: 12, sessionDurationMinutes: 8, toolCallRatePerTurn: 0.6 },
    features: { sessionManagement: false, shortTermMemory: true, longTermMemory: true, gateway: true, observability: true, policyEngine: false, codeInterpreter: false, evaluations: false },
  },
  {
    id: "code-assistant",
    nameKo: "코드 어시스턴트",
    nameEn: "Code Assistant",
    descriptionKo: "코드 생성, 실행, 디버깅 지원",
    descriptionEn: "Code generation, execution, and debugging support",
    icon: "code",
    workload: { monthlyActiveUsers: 500, sessionsPerUserPerDay: 4, turnsPerSession: 20, sessionDurationMinutes: 30, toolCallRatePerTurn: 0.3 },
    features: { sessionManagement: true, shortTermMemory: true, longTermMemory: false, gateway: false, observability: false, policyEngine: false, codeInterpreter: true, evaluations: true },
  },
  {
    id: "multi-step-workflow",
    nameKo: "멀티스텝 워크플로우",
    nameEn: "Multi-Step Workflow Agent",
    descriptionKo: "복잡한 비즈니스 프로세스 자동화",
    descriptionEn: "Complex business process automation",
    icon: "git-branch",
    workload: { monthlyActiveUsers: 200, sessionsPerUserPerDay: 2, turnsPerSession: 30, sessionDurationMinutes: 20, toolCallRatePerTurn: 0.8 },
    features: { sessionManagement: true, shortTermMemory: true, longTermMemory: true, gateway: true, observability: true, policyEngine: true, codeInterpreter: true, evaluations: true },
  },
  {
    id: "devops-incident",
    nameKo: "DevOps 인시던트 대응",
    nameEn: "DevOps Incident Response",
    descriptionKo: "로그 분석, 알람 대응, 런북 자동 실행",
    descriptionEn: "Log analysis, alarm response, runbook automation",
    icon: "siren",
    workload: { monthlyActiveUsers: 50, sessionsPerUserPerDay: 3, turnsPerSession: 25, sessionDurationMinutes: 45, toolCallRatePerTurn: 0.7 },
    features: { sessionManagement: false, shortTermMemory: true, longTermMemory: false, gateway: true, observability: true, policyEngine: true, codeInterpreter: true, evaluations: false },
  },
  {
    id: "data-analysis",
    nameKo: "데이터 분석 에이전트",
    nameEn: "Data Analysis Agent",
    descriptionKo: "자연어 데이터 쿼리, 시각화, 리포트 생성",
    descriptionEn: "Natural language data query, visualization, report generation",
    icon: "bar-chart-3",
    workload: { monthlyActiveUsers: 300, sessionsPerUserPerDay: 3, turnsPerSession: 15, sessionDurationMinutes: 40, toolCallRatePerTurn: 0.4 },
    features: { sessionManagement: false, shortTermMemory: true, longTermMemory: true, gateway: false, observability: false, policyEngine: false, codeInterpreter: true, evaluations: true },
  },
  {
    id: "sales-marketing",
    nameKo: "영업/마케팅 에이전트",
    nameEn: "Sales & Marketing Agent",
    descriptionKo: "리드 분석, CRM 연동, 개인화 콘텐츠 생성",
    descriptionEn: "Lead analysis, CRM integration, personalized content generation",
    icon: "megaphone",
    workload: { monthlyActiveUsers: 2000, sessionsPerUserPerDay: 2, turnsPerSession: 10, sessionDurationMinutes: 8, toolCallRatePerTurn: 0.5 },
    features: { sessionManagement: true, shortTermMemory: true, longTermMemory: true, gateway: true, observability: false, policyEngine: false, codeInterpreter: false, evaluations: false },
  },
  {
    id: "security-compliance",
    nameKo: "보안 컴플라이언스",
    nameEn: "Security & Compliance Agent",
    descriptionKo: "보안 이벤트 분석, 컴플라이언스 체크 자동화",
    descriptionEn: "Security event analysis, compliance check automation",
    icon: "shield-check",
    workload: { monthlyActiveUsers: 100, sessionsPerUserPerDay: 5, turnsPerSession: 12, sessionDurationMinutes: 15, toolCallRatePerTurn: 0.6 },
    features: { sessionManagement: false, shortTermMemory: true, longTermMemory: false, gateway: true, observability: true, policyEngine: true, codeInterpreter: false, evaluations: false },
  },
];

export const DEFAULT_LABOR: SimulationParams["labor"] = {
  includeLabor: true,
  engineerMonthlySalary: 700, // 700만원/월 (한국 시니어 DevOps 기준)
  amortizationMonths: 12,
};

export function getPresetById(id: string): ScenarioPreset | undefined {
  return SCENARIO_PRESETS.find((p) => p.id === id);
}
