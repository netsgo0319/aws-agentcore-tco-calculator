"use client";

import { useMemo, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useSimulationStore, encodeParamsToURL, decodeParamsFromURL } from "@/store/simulation";
import { calculateAll, calculateScalingCurve } from "@/lib/calculator";
import { getHiddenCostInsights } from "@/lib/calculator/hidden-costs";
import { SCENARIO_PRESETS } from "@/lib/presets";
import { Header } from "@/components/layout/Header";
import { ParameterPanel } from "@/components/dashboard/ParameterPanel";
import { CostSummaryCards } from "@/components/dashboard/CostSummaryCards";
import { CostBreakdownChart } from "@/components/dashboard/CostBreakdownChart";
import { ScalingCurve } from "@/components/dashboard/ScalingCurve";
import { HiddenCostHighlight } from "@/components/dashboard/HiddenCostHighlight";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Share2, ArrowLeft, Rocket, FileDown } from "lucide-react";

export default function DashboardPage() {
  const t = useTranslations();
  const locale = useLocale();
  const store = useSimulationStore();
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

  const params = store.getSimulationParams();
  const result = useMemo(() => calculateAll(params), [params]);
  const scalingData = useMemo(() => calculateScalingCurve(params), [params]);
  const hiddenInsights = useMemo(
    () => getHiddenCostInsights(params.features, params.labor),
    [params.features, params.labor]
  );

  function handleShare() {
    const encoded = encodeParamsToURL(params);
    const url = `${window.location.origin}${window.location.pathname}?config=${encoded}`;
    navigator.clipboard.writeText(url);
  }

  async function handleDownloadReport() {
    const { generatePdfReport } = await import("@/lib/report");
    await generatePdfReport(params, result, hiddenInsights, locale);
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Scenario badge */}
        {store.scenarioId && store.scenarioId !== "custom" && (() => {
          const preset = SCENARIO_PRESETS.find((p) => p.id === store.scenarioId);
          if (!preset) return null;
          return (
            <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 text-stone-600 text-sm">
              <span className="font-medium">{locale === "ko" ? preset.nameKo : preset.nameEn}</span>
              <span className="text-stone-400">|</span>
              <span className="text-xs text-stone-400">{locale === "ko" ? "시나리오 기반" : "Scenario-based"}</span>
            </div>
          );
        })()}

        <div className="flex items-center justify-between mb-6">
          <a href="wizard" className="flex items-center gap-1 text-sm text-stone-500 hover:text-stone-900 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            {t("dashboard.backToWizard")}
          </a>
          <div className="flex items-center gap-2">
            <button onClick={handleDownloadReport}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 hover:bg-stone-100 transition-colors">
              <FileDown className="w-4 h-4" />
              {locale === "ko" ? "리포트 다운로드" : "Download Report"}
            </button>
            <button onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 hover:bg-stone-100 transition-colors">
              <Share2 className="w-4 h-4" />
              {t("common.share")}
            </button>
          </div>
        </div>

        <Tabs defaultValue="simulation" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="simulation">{t("deploy.tabSimulation")}</TabsTrigger>
            <TabsTrigger value="deploy" className="opacity-50">{t("deploy.tabLiveTest")} (TBD)</TabsTrigger>
          </TabsList>

          <TabsContent value="simulation">
            <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
              <ParameterPanel />
              <div className="space-y-6">
                <CostSummaryCards result={result} />
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <CostBreakdownChart result={result} />
                  <ScalingCurve data={scalingData} currentUsers={params.workload.monthlyActiveUsers} />
                </div>
                <HiddenCostHighlight insights={hiddenInsights} />

                {/* Pricing basis info */}
                <div className="bg-stone-100 rounded-xl p-4 text-xs text-stone-500 space-y-1">
                  <p className="font-semibold text-stone-600">
                    {locale === "ko" ? "가격 산정 기준" : "Pricing Basis"}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0.5">
                    <p>{locale === "ko" ? "리전" : "Region"}: <span className="font-mono text-stone-700">ap-northeast-2 (Seoul)</span></p>
                    <p>{locale === "ko" ? "가격 소스" : "Price Source"}: <span className="text-stone-700">AWS Pricing API (2026-04-16)</span></p>
                    <p>EKS/EC2: <span className="font-mono text-stone-700">m5.xlarge</span> (4 vCPU, 16 GiB) @ <span className="font-mono text-stone-700">$0.236/hr</span></p>
                    <p>ECS: <span className="font-mono text-stone-700">Fargate</span> @ <span className="font-mono text-stone-700">$0.04656/vCPU-hr + $0.00511/GB-hr</span></p>
                    <p>{locale === "ko" ? "세션/메모리" : "Session/Memory"}: <span className="font-mono text-stone-700">ElastiCache Valkey Serverless</span></p>
                    <p>{locale === "ko" ? "벡터 검색" : "Vector Search"}: <span className="font-mono text-stone-700">OpenSearch Serverless (4 OCU min)</span></p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="deploy">
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center mb-4">
                <Rocket className="w-7 h-7 text-stone-400" />
              </div>
              <h3 className="text-lg font-semibold text-stone-700">
                {locale === "ko" ? "실제 배포 테스트 (준비 중)" : "Live Deploy Test (Coming Soon)"}
              </h3>
              <p className="text-sm text-stone-400 mt-2 max-w-md">
                {locale === "ko"
                  ? "AgentCore, EKS, ECS, EC2에 동일한 에이전트를 배포하고 실제 비용과 성능을 측정하는 기능입니다. 곧 제공됩니다."
                  : "Deploy the same agent on AgentCore, EKS, ECS, and EC2 to measure real costs and performance. Coming soon."}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
