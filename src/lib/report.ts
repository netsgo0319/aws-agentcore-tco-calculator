import jsPDF from "jspdf";
import type { SimulationResult } from "./calculator";
import type { SimulationParams } from "./calculator/types";
import type { HiddenCostInsight } from "./calculator/hidden-costs";
import { KRW_PER_USD } from "./calculator/pricing";

function fmtKrw(usd: number): string {
  const krw = Math.round(usd * KRW_PER_USD);
  return `₩${krw.toLocaleString()}`;
}

function fmtUsd(usd: number): string {
  return `$${usd.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

async function loadKoreanFont(doc: jsPDF): Promise<void> {
  const resp = await fetch("/fonts/NotoSansKR.ttf");
  const buffer = await resp.arrayBuffer();
  const base64 = btoa(
    new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
  );
  doc.addFileToVFS("NotoSansKR.ttf", base64);
  doc.addFont("NotoSansKR.ttf", "NotoSansKR", "normal");
}

const FEATURE_NAMES: Record<string, { ko: string; en: string }> = {
  sessionManagement: { ko: "세션 관리", en: "Session Management" },
  shortTermMemory: { ko: "단기 메모리", en: "Short-term Memory" },
  longTermMemory: { ko: "장기 메모리", en: "Long-term Memory" },
  gateway: { ko: "도구 오케스트레이션", en: "Tool Orchestration" },
  observability: { ko: "관측성", en: "Observability" },
  policyEngine: { ko: "정책 엔진", en: "Policy Engine" },
  codeInterpreter: { ko: "코드 인터프리터", en: "Code Interpreter" },
  evaluations: { ko: "평가", en: "Evaluations" },
};

const CATEGORIES = [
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

const PROVIDERS = [
  { key: "agentcore" as const, name: "AgentCore" },
  { key: "eks" as const, name: "EKS" },
  { key: "ecs" as const, name: "ECS" },
  { key: "ec2" as const, name: "EC2" },
];

function renderSection(
  doc: jsPDF,
  params: SimulationParams,
  result: SimulationResult,
  insights: HiddenCostInsight[],
  lang: "ko" | "en",
  startY: number
): number {
  const pw = doc.internal.pageSize.getWidth();
  const isKo = lang === "ko";
  const fmtAmount = isKo ? fmtKrw : fmtUsd;
  let y = startY;

  const checkPage = () => {
    if (y > 265) { doc.addPage(); y = 20; doc.setFont("NotoSansKR"); }
  };

  // Title
  doc.setFont("NotoSansKR");
  doc.setFontSize(18);
  doc.setTextColor(0);
  doc.text(isKo ? "AgentCore TCO 비교 리포트" : "AgentCore TCO Comparison Report", pw / 2, y, { align: "center" });
  y += 7;
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(
    isKo
      ? `${new Date().toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}  |  리전: ap-northeast-2 (서울)  |  환율: 1 USD = ${KRW_PER_USD.toLocaleString()}원`
      : `${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}  |  Region: ap-northeast-2 (Seoul)  |  Rate: 1 USD = ${KRW_PER_USD.toLocaleString()} KRW`,
    pw / 2, y, { align: "center" }
  );
  y += 12;

  // Workload
  doc.setTextColor(0);
  doc.setFontSize(12);
  doc.text(isKo ? "워크로드 설정" : "Workload Parameters", 15, y);
  y += 7;
  doc.setFontSize(9);

  const wl = params.workload;
  const wRows = isKo
    ? [
        ["월간 활성 사용자", wl.monthlyActiveUsers.toLocaleString() + "명"],
        ["사용자당 일일 세션", wl.sessionsPerUserPerDay + "회"],
        ["세션당 턴 수", wl.turnsPerSession + "턴"],
        ["평균 세션 지속시간", wl.sessionDurationMinutes + "분"],
        ["턴당 도구 호출 비율", (wl.toolCallRatePerTurn * 100).toFixed(0) + "%"],
      ]
    : [
        ["Monthly Active Users", wl.monthlyActiveUsers.toLocaleString()],
        ["Sessions / User / Day", wl.sessionsPerUserPerDay.toString()],
        ["Turns / Session", wl.turnsPerSession.toString()],
        ["Avg Session Duration", wl.sessionDurationMinutes + " min"],
        ["Tool Call Rate / Turn", (wl.toolCallRatePerTurn * 100).toFixed(0) + "%"],
      ];
  for (const [k, v] of wRows) { doc.text(k, 20, y); doc.text(v, 100, y); y += 5; }
  y += 3;

  // Features
  doc.setFontSize(12);
  doc.text(isKo ? "선택된 에이전트 기능" : "Selected Agent Features", 15, y);
  y += 7;
  doc.setFontSize(9);
  const enabled = Object.entries(params.features)
    .filter(([, v]) => v)
    .map(([k]) => FEATURE_NAMES[k]?.[lang] || k);
  doc.text(enabled.join(", "), 20, y, { maxWidth: pw - 40 });
  y += Math.ceil(enabled.join(", ").length / 70) * 4 + 3;

  // Labor
  if (params.labor.includeLabor) {
    const salaryKrw = params.labor.engineerMonthlySalary * 10000;
    doc.text(
      isKo
        ? `인건비: 월 ${salaryKrw.toLocaleString()}원  |  운영 예상 기간: ${params.labor.amortizationMonths}개월`
        : `Labor: $${Math.round(salaryKrw / KRW_PER_USD).toLocaleString()}/mo (${salaryKrw.toLocaleString()} KRW)  |  Operation: ${params.labor.amortizationMonths} months`,
      20, y, { maxWidth: pw - 40 }
    );
  } else {
    doc.text(isKo ? "인건비: 미포함" : "Labor Costs: Excluded", 20, y);
  }
  y += 8;

  // Cost Table
  doc.setFontSize(12);
  doc.text(isKo ? "월간 비용 비교" : "Monthly Cost Comparison", 15, y);
  y += 8;

  const cols = [20, 68, 104, 140, 170];
  doc.setFontSize(8);
  doc.setFillColor(240, 240, 238);
  doc.rect(15, y - 3.5, pw - 30, 6, "F");
  doc.text(isKo ? "항목" : "Category", cols[0], y);
  PROVIDERS.forEach((p, i) => doc.text(p.name, cols[i + 1], y));
  y += 6;

  for (const cat of CATEGORIES) {
    doc.text(isKo ? cat.ko : cat.en, cols[0], y);
    PROVIDERS.forEach((p, i) => {
      const val = result[p.key].breakdown[cat.key as keyof typeof result.agentcore.breakdown];
      doc.text(fmtAmount(val), cols[i + 1], y);
    });
    y += 4.5;
    checkPage();
  }

  y += 1;
  doc.setFillColor(240, 240, 238);
  doc.rect(15, y - 3.5, pw - 30, 6, "F");
  doc.text(isKo ? "월 합계" : "TOTAL /month", cols[0], y);
  PROVIDERS.forEach((p, i) => {
    doc.text(fmtAmount(result[p.key].totalMonthlyCost), cols[i + 1], y);
  });
  y += 10;

  // Savings
  doc.setFontSize(11);
  doc.text(isKo ? "AgentCore 대비 추가 비용" : "Cost Difference vs AgentCore", 15, y);
  y += 7;
  doc.setFontSize(9);

  const base = result.agentcore.totalMonthlyCost;
  for (const p of PROVIDERS.filter((p) => p.key !== "agentcore")) {
    const diff = result[p.key].totalMonthlyCost - base;
    const pct = base > 0 ? ((diff / base) * 100).toFixed(0) : "0";
    const sign = diff > 0 ? "+" : "";
    doc.text(`${p.name}: ${sign}${fmtAmount(diff)} (${sign}${pct}%)`, 20, y);
    y += 5.5;
  }
  y += 5;
  checkPage();

  // Hidden Costs
  if (insights.length > 0) {
    checkPage();
    doc.setFontSize(11);
    doc.text(isKo ? "숨은 비용 (Self-Managed 추가 비용)" : "Hidden Costs (Self-Managed Additional)", 15, y);
    y += 7;
    doc.setFontSize(8);

    for (const ins of insights) {
      checkPage();
      const name = FEATURE_NAMES[ins.feature]?.[lang] || ins.feature;
      doc.text(`${name}: +${fmtAmount(ins.monthlyCost)} /${isKo ? "월" : "mo"}`, 20, y);
      y += 4;
      doc.setTextColor(100);
      const desc = isKo ? ins.descriptionKo : ins.descriptionEn;
      doc.text(desc, 25, y, { maxWidth: pw - 50 });
      doc.setTextColor(0);
      y += Math.ceil(desc.length / 80) * 3.5 + 3;
    }
  }

  return y;
}

export async function generatePdfReport(
  params: SimulationParams,
  result: SimulationResult,
  insights: HiddenCostInsight[],
  _locale: string
): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Load Korean font
  await loadKoreanFont(doc);

  // === Korean section ===
  renderSection(doc, params, result, insights, "ko", 20);

  // Footer for Korean section
  const ph = doc.internal.pageSize.getHeight();
  doc.setFont("NotoSansKR");
  doc.setFontSize(7);
  doc.setTextColor(160);
  doc.text("AWS Pricing API 기반 시뮬레이션 (서울 리전). 실제 비용은 사용 패턴에 따라 달라질 수 있습니다.", doc.internal.pageSize.getWidth() / 2, ph - 10, { align: "center" });

  // === English section (new page) ===
  doc.addPage();
  renderSection(doc, params, result, insights, "en", 20);

  // Footer for English section
  doc.setFont("NotoSansKR");
  doc.setFontSize(7);
  doc.setTextColor(160);
  doc.text("Simulation based on AWS Pricing API (ap-northeast-2, Seoul). Actual costs may vary.", doc.internal.pageSize.getWidth() / 2, ph - 10, { align: "center" });

  doc.save(`agentcore-tco-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
