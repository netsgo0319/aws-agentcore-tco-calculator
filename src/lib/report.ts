import jsPDF from "jspdf";
import type { SimulationResult } from "./calculator";
import type { SimulationParams } from "./calculator/types";
import type { HiddenCostInsight } from "./calculator/hidden-costs";
import { fmtCostPdf } from "./currency";

let _locale = "ko";
function fmt(n: number): string {
  return fmtCostPdf(n, _locale);
}

export async function generatePdfReport(
  params: SimulationParams,
  result: SimulationResult,
  insights: HiddenCostInsight[],
  locale: string
): Promise<void> {
  _locale = locale;
  // PDF always uses English labels (jsPDF doesn't support Korean glyphs)
  // but amounts use locale-aware formatting (KRW for ko, USD for en)
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Title
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("AgentCore TCO Comparison Report", pageWidth / 2, y, { align: "center" });
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(128);
  doc.text(new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), pageWidth / 2, y, { align: "center" });
  doc.text(`Region: ap-northeast-2 (Seoul) | Currency: ${locale === "ko" ? "KRW" : "USD"}`, pageWidth / 2, y + 5, { align: "center" });
  y += 18;

  // Workload Parameters
  doc.setTextColor(0);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Workload Parameters", 15, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const workloadLines = [
    ["Monthly Active Users", params.workload.monthlyActiveUsers.toLocaleString()],
    ["Sessions / User / Day", params.workload.sessionsPerUserPerDay.toString()],
    ["Turns / Session", params.workload.turnsPerSession.toString()],
    ["Session Duration (min)", params.workload.sessionDurationMinutes.toString()],
    ["Tool Call Rate", `${(params.workload.toolCallRatePerTurn * 100).toFixed(0)}%`],
  ];
  for (const [label, value] of workloadLines) {
    doc.text(`${label}: ${value}`, 20, y);
    y += 5;
  }
  y += 5;

  // Features
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Selected Features", 15, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const featureNames: Record<string, string> = {
    sessionManagement: "Session Management",
    shortTermMemory: "Short-term Memory",
    longTermMemory: "Long-term Memory",
    gateway: "Tool Orchestration (Gateway)",
    observability: "Observability",
    policyEngine: "Policy Engine",
    codeInterpreter: "Code Interpreter",
    evaluations: "Evaluations",
  };
  const enabledFeatures = Object.entries(params.features)
    .filter(([, v]) => v)
    .map(([k]) => featureNames[k] || k);
  doc.text(enabledFeatures.join(", "), 20, y, { maxWidth: pageWidth - 40 });
  y += Math.ceil(enabledFeatures.join(", ").length / 80) * 5 + 5;

  // Labor settings
  if (params.labor.includeLabor) {
    doc.text(`Engineer Salary: ${params.labor.engineerMonthlySalary.toLocaleString()} (x10,000 KRW/mo) | Operation Period: ${params.labor.amortizationMonths} months`, 20, y, { maxWidth: pageWidth - 40 });
    y += 8;
  } else {
    doc.text("Labor Costs: Excluded", 20, y);
    y += 8;
  }

  // Cost Comparison Table
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Monthly Cost Comparison", 15, y);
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
  doc.text("Category", colX[0], y);
  providers.forEach((p, i) => doc.text(p.name, colX[i + 1], y));
  y += 8;

  // Table rows
  doc.setFont("helvetica", "normal");
  const categories = [
    { key: "compute", label: "Compute" },
    { key: "memory", label: "Memory / DB" },
    { key: "gateway", label: "Gateway" },
    { key: "observability", label: "Observability" },
    { key: "security", label: "Security" },
    { key: "codeInterpreter", label: "Code Interpreter" },
    { key: "evaluations", label: "Evaluations" },
    { key: "laborDevelopment", label: "Dev Labor" },
    { key: "laborOperations", label: "Ops Labor" },
  ];

  for (const cat of categories) {
    doc.text(cat.label, colX[0], y);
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
  doc.text("Monthly Total", colX[0], y);
  providers.forEach((p, i) => {
    doc.text(fmt(result[p.key].totalMonthlyCost), colX[i + 1], y);
  });
  y += 12;

  // Savings summary
  const agentCoreCost = result.agentcore.totalMonthlyCost;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Savings vs AgentCore", 15, y);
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
    doc.text("Hidden Costs (Self-Managed Additional)", 15, y);
    y += 8;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    for (const insight of insights) {
      const name = featureNames[insight.feature] || insight.feature;
      doc.text(`${name}: +${fmt(insight.monthlyCost)}/mo`, 20, y);
      y += 4;
      doc.setTextColor(128);
      doc.text(insight.descriptionEn, 25, y, { maxWidth: pageWidth - 50 });
      doc.setTextColor(0);
      y += Math.ceil(insight.descriptionEn.length / 90) * 4 + 3;
    }
  }

  // Footer
  y = doc.internal.pageSize.getHeight() - 15;
  doc.setFontSize(8);
  doc.setTextColor(180);
  doc.text(
    "Simulation based on AWS Pricing API (ap-northeast-2, Seoul). Actual costs may vary.",
    pageWidth / 2,
    y,
    { align: "center" }
  );

  doc.save(`agentcore-tco-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
