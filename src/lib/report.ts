import jsPDF from "jspdf";
import type { SimulationResult } from "./calculator";
import type { SimulationParams } from "./calculator/types";
import type { HiddenCostInsight } from "./calculator/hidden-costs";
import { KRW_PER_USD } from "./calculator/pricing";

/**
 * PDF uses ASCII-only text (jsPDF Helvetica can't render Korean/CJK).
 * All labels are in English. Amounts show both KRW and USD.
 */
function fmtDual(usd: number): string {
  const krw = usd * KRW_PER_USD;
  const manWon = Math.round(krw / 10000);
  if (manWon >= 1) {
    return `KRW ${manWon.toLocaleString()}man ($${usd.toLocaleString(undefined, { maximumFractionDigits: 0 })})`;
  }
  return `$${usd.toLocaleString(undefined, { maximumFractionDigits: 0 })} (KRW ${Math.round(krw).toLocaleString()})`;
}

function fmtShort(usd: number): string {
  const krw = usd * KRW_PER_USD;
  const manWon = Math.round(krw / 10000);
  if (manWon >= 1) return `${manWon.toLocaleString()}man`;
  return `$${Math.round(usd)}`;
}

export async function generatePdfReport(
  params: SimulationParams,
  result: SimulationResult,
  insights: HiddenCostInsight[],
  _locale: string
): Promise<void> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  let y = 20;

  // === Title ===
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("AgentCore TCO Comparison Report", pw / 2, y, { align: "center" });
  y += 8;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120);
  doc.text(
    `${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}  |  Region: ap-northeast-2 (Seoul)  |  1 USD = ${KRW_PER_USD.toLocaleString()} KRW`,
    pw / 2, y, { align: "center" }
  );
  y += 12;

  // === Workload ===
  doc.setTextColor(0);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Workload Parameters", 15, y);
  y += 7;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  const wl = params.workload;
  const wRows = [
    ["Monthly Active Users", wl.monthlyActiveUsers.toLocaleString()],
    ["Sessions / User / Day", wl.sessionsPerUserPerDay.toString()],
    ["Turns / Session", wl.turnsPerSession.toString()],
    ["Avg Session Duration", `${wl.sessionDurationMinutes} min`],
    ["Tool Call Rate / Turn", `${(wl.toolCallRatePerTurn * 100).toFixed(0)}%`],
  ];
  for (const [k, v] of wRows) {
    doc.text(k, 20, y);
    doc.text(v, 90, y);
    y += 5;
  }
  y += 3;

  // === Features ===
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Selected Agent Features", 15, y);
  y += 7;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  const fNames: Record<string, string> = {
    sessionManagement: "Session Management",
    shortTermMemory: "Short-term Memory",
    longTermMemory: "Long-term Memory",
    gateway: "Tool Orchestration (Gateway)",
    observability: "Observability",
    policyEngine: "Policy Engine",
    codeInterpreter: "Code Interpreter",
    evaluations: "Evaluations",
  };
  const enabled = Object.entries(params.features)
    .filter(([, v]) => v)
    .map(([k]) => fNames[k] || k);
  doc.text(enabled.join(", "), 20, y, { maxWidth: pw - 40 });
  y += Math.ceil(enabled.join(", ").length / 90) * 4 + 5;

  // === Labor ===
  if (params.labor.includeLabor) {
    doc.text(
      `Labor: ${params.labor.engineerMonthlySalary.toLocaleString()}man KRW/mo (= $${Math.round(params.labor.engineerMonthlySalary * 10000 / KRW_PER_USD).toLocaleString()}/mo)  |  Operation Period: ${params.labor.amortizationMonths} months`,
      20, y, { maxWidth: pw - 40 }
    );
  } else {
    doc.text("Labor Costs: Excluded", 20, y);
  }
  y += 8;

  // === Cost Table ===
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Monthly Cost Comparison (KRW man / USD)", 15, y);
  y += 8;

  const provs = [
    { key: "agentcore" as const, name: "AgentCore" },
    { key: "eks" as const, name: "EKS" },
    { key: "ecs" as const, name: "ECS" },
    { key: "ec2" as const, name: "EC2" },
  ];
  const cols = [20, 70, 105, 140, 170];

  // Header
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setFillColor(240, 240, 238);
  doc.rect(15, y - 3.5, pw - 30, 6, "F");
  doc.text("Category", cols[0], y);
  provs.forEach((p, i) => doc.text(p.name, cols[i + 1], y));
  y += 6;

  // Rows
  doc.setFont("helvetica", "normal");
  const cats = [
    { key: "compute", label: "Compute" },
    { key: "memory", label: "Memory/DB" },
    { key: "gateway", label: "Gateway" },
    { key: "observability", label: "Observability" },
    { key: "security", label: "Security" },
    { key: "codeInterpreter", label: "Code Interpreter" },
    { key: "evaluations", label: "Evaluations" },
    { key: "laborDevelopment", label: "Dev Labor" },
    { key: "laborOperations", label: "Ops Labor" },
  ];

  for (const cat of cats) {
    doc.text(cat.label, cols[0], y);
    provs.forEach((p, i) => {
      const val = result[p.key].breakdown[cat.key as keyof typeof result.agentcore.breakdown];
      doc.text(fmtShort(val), cols[i + 1], y);
    });
    y += 4.5;
  }

  // Total
  y += 1;
  doc.setFont("helvetica", "bold");
  doc.setFillColor(240, 240, 238);
  doc.rect(15, y - 3.5, pw - 30, 6, "F");
  doc.text("TOTAL /month", cols[0], y);
  provs.forEach((p, i) => {
    doc.text(fmtShort(result[p.key].totalMonthlyCost), cols[i + 1], y);
  });
  y += 10;

  // === Savings ===
  doc.setFontSize(11);
  doc.text("Cost Difference vs AgentCore", 15, y);
  y += 7;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  const base = result.agentcore.totalMonthlyCost;
  for (const p of provs.filter((p) => p.key !== "agentcore")) {
    const diff = result[p.key].totalMonthlyCost - base;
    const pct = base > 0 ? ((diff / base) * 100).toFixed(0) : "0";
    const sign = diff > 0 ? "+" : "";
    doc.text(`${p.name}: ${sign}${fmtDual(diff)}  (${sign}${pct}%)`, 20, y);
    y += 5.5;
  }
  y += 5;

  // === Hidden Costs ===
  if (insights.length > 0) {
    if (y > 235) { doc.addPage(); y = 20; }
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Hidden Costs of Self-Managed (development + operations)", 15, y);
    y += 7;
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");

    for (const ins of insights) {
      const name = fNames[ins.feature] || ins.feature;
      doc.setFont("helvetica", "bold");
      doc.text(`${name}: +${fmtDual(ins.monthlyCost)} /mo`, 20, y);
      y += 4;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(ins.descriptionEn, 25, y, { maxWidth: pw - 50 });
      doc.setTextColor(0);
      y += Math.ceil(ins.descriptionEn.length / 100) * 3.5 + 3;
    }
  }

  // === Footer ===
  const fy = doc.internal.pageSize.getHeight() - 12;
  doc.setFontSize(7);
  doc.setTextColor(160);
  doc.text(
    "Based on AWS Pricing API (ap-northeast-2, Seoul). KRW amounts shown in \"man\" (x10,000 KRW). Actual costs may vary.",
    pw / 2, fy, { align: "center" }
  );

  doc.save(`agentcore-tco-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
