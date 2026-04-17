import jsPDF from "jspdf";
import type { SimulationResult } from "./calculator";
import type { SimulationParams } from "./calculator/types";
import type { HiddenCostInsight } from "./calculator/hidden-costs";
import { fmtCost } from "./currency";

let _locale = "ko";
function fmt(n: number): string {
  return fmtCost(n, _locale);
}

export async function generatePdfReport(
  params: SimulationParams,
  result: SimulationResult,
  insights: HiddenCostInsight[],
  locale: string
): Promise<void> {
  const isKo = locale === "ko";
  _locale = locale;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Title
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(isKo ? "AgentCore TCO 비교 리포트" : "AgentCore TCO Comparison Report", pageWidth / 2, y, { align: "center" });
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(128);
  doc.text(new Date().toLocaleDateString(locale === "ko" ? "ko-KR" : "en-US", { year: "numeric", month: "long", day: "numeric" }), pageWidth / 2, y, { align: "center" });
  y += 15;

  // Workload Parameters
  doc.setTextColor(0);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(isKo ? "워크로드 설정" : "Workload Parameters", 15, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const workloadLines = [
    [isKo ? "월간 활성 사용자" : "Monthly Active Users", params.workload.monthlyActiveUsers.toLocaleString()],
    [isKo ? "일일 세션/사용자" : "Sessions/User/Day", params.workload.sessionsPerUserPerDay.toString()],
    [isKo ? "세션당 턴 수" : "Turns/Session", params.workload.turnsPerSession.toString()],
    [isKo ? "세션 지속시간(분)" : "Session Duration (min)", params.workload.sessionDurationMinutes.toString()],
    [isKo ? "도구 호출 비율" : "Tool Call Rate", `${(params.workload.toolCallRatePerTurn * 100).toFixed(0)}%`],
  ];
  for (const [label, value] of workloadLines) {
    doc.text(`${label}: ${value}`, 20, y);
    y += 5;
  }
  y += 5;

  // Features
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(isKo ? "선택된 기능" : "Selected Features", 15, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const featureNames: Record<string, { ko: string; en: string }> = {
    sessionManagement: { ko: "세션 관리", en: "Session Management" },
    shortTermMemory: { ko: "단기 메모리", en: "Short-term Memory" },
    longTermMemory: { ko: "장기 메모리", en: "Long-term Memory" },
    gateway: { ko: "도구 오케스트레이션", en: "Tool Orchestration" },
    observability: { ko: "관측성", en: "Observability" },
    policyEngine: { ko: "정책 엔진", en: "Policy Engine" },
    codeInterpreter: { ko: "코드 인터프리터", en: "Code Interpreter" },
    evaluations: { ko: "평가", en: "Evaluations" },
  };
  const enabledFeatures = Object.entries(params.features)
    .filter(([, v]) => v)
    .map(([k]) => featureNames[k]?.[isKo ? "ko" : "en"] || k);
  doc.text(enabledFeatures.join(", "), 20, y, { maxWidth: pageWidth - 40 });
  y += Math.ceil(enabledFeatures.join(", ").length / 80) * 5 + 5;

  // Cost Comparison Table
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(isKo ? "월간 비용 비교" : "Monthly Cost Comparison", 15, y);
  y += 10;

  const providers = [
    { key: "agentcore" as const, name: "AgentCore" },
    { key: "eks" as const, name: "EKS" },
    { key: "ecs" as const, name: "ECS Fargate" },
    { key: "ec2" as const, name: "EC2" },
  ];

  // Table header
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setFillColor(245, 245, 244);
  doc.rect(15, y - 4, pageWidth - 30, 7, "F");
  const colX = [20, 65, 100, 135, 170];
  doc.text(isKo ? "항목" : "Category", colX[0], y);
  providers.forEach((p, i) => doc.text(p.name, colX[i + 1], y));
  y += 8;

  // Table rows
  doc.setFont("helvetica", "normal");
  const categories = [
    { key: "compute", ko: "컴퓨팅", en: "Compute" },
    { key: "memory", ko: "메모리/DB", en: "Memory/DB" },
    { key: "gateway", ko: "Gateway", en: "Gateway" },
    { key: "observability", ko: "관측성", en: "Observability" },
    { key: "security", ko: "보안", en: "Security" },
    { key: "codeInterpreter", ko: "코드 인터프리터", en: "Code Interpreter" },
    { key: "evaluations", ko: "평가", en: "Evaluations" },
    { key: "laborDevelopment", ko: "개발 인건비", en: "Dev Labor" },
    { key: "laborOperations", ko: "운영 인건비", en: "Ops Labor" },
  ];

  for (const cat of categories) {
    doc.text(isKo ? cat.ko : cat.en, colX[0], y);
    providers.forEach((p, i) => {
      const val = result[p.key].breakdown[cat.key as keyof typeof result.agentcore.breakdown];
      doc.text(fmt(val), colX[i + 1], y);
    });
    y += 5;
  }

  // Total row
  y += 2;
  doc.setFont("helvetica", "bold");
  doc.setFillColor(245, 245, 244);
  doc.rect(15, y - 4, pageWidth - 30, 7, "F");
  doc.text(isKo ? "월 총액" : "Monthly Total", colX[0], y);
  providers.forEach((p, i) => {
    doc.text(fmt(result[p.key].totalMonthlyCost), colX[i + 1], y);
  });
  y += 12;

  // Savings summary
  const agentCoreCost = result.agentcore.totalMonthlyCost;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(isKo ? "AgentCore 대비 절감/추가 비용" : "Savings vs AgentCore", 15, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  for (const p of providers.filter((p) => p.key !== "agentcore")) {
    const diff = result[p.key].totalMonthlyCost - agentCoreCost;
    const pct = agentCoreCost > 0 ? ((diff / agentCoreCost) * 100).toFixed(0) : "0";
    const sign = diff > 0 ? "+" : "";
    doc.text(`${p.name}: ${sign}${fmt(diff)} (${sign}${pct}%)`, 20, y);
    y += 6;
  }
  y += 5;

  // Hidden costs
  if (insights.length > 0) {
    if (y > 240) { doc.addPage(); y = 20; }
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(isKo ? "숨은 비용 (Self-Managed 추가 비용)" : "Hidden Costs (Self-Managed Additional)", 15, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    for (const insight of insights) {
      const name = featureNames[insight.feature]?.[isKo ? "ko" : "en"] || insight.feature;
      doc.text(`${name}: +${fmt(insight.monthlyCost)}/mo`, 20, y);
      y += 4;
      doc.setTextColor(128);
      const desc = isKo ? insight.descriptionKo : insight.descriptionEn;
      doc.text(desc, 25, y, { maxWidth: pageWidth - 50 });
      doc.setTextColor(0);
      y += Math.ceil(desc.length / 90) * 4 + 3;
    }
  }

  // Footer
  y = doc.internal.pageSize.getHeight() - 15;
  doc.setFontSize(8);
  doc.setTextColor(180);
  doc.text(
    isKo
      ? "AWS 공식 가격 기반 시뮬레이션입니다. 실제 비용은 사용 패턴에 따라 달라질 수 있습니다."
      : "Simulation based on official AWS pricing. Actual costs may vary based on usage patterns.",
    pageWidth / 2,
    y,
    { align: "center" }
  );

  doc.save(`agentcore-tco-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
