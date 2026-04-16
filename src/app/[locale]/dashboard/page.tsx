"use client";

import { useMemo, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useSimulationStore, encodeParamsToURL, decodeParamsFromURL } from "@/store/simulation";
import { calculateAll, calculateScalingCurve } from "@/lib/calculator";
import { getHiddenCostInsights } from "@/lib/calculator/hidden-costs";
import { Header } from "@/components/layout/Header";
import { ParameterPanel } from "@/components/dashboard/ParameterPanel";
import { CostSummaryCards } from "@/components/dashboard/CostSummaryCards";
import { CostBreakdownChart } from "@/components/dashboard/CostBreakdownChart";
import { ScalingCurve } from "@/components/dashboard/ScalingCurve";
import { HiddenCostHighlight } from "@/components/dashboard/HiddenCostHighlight";
import { DeployTab } from "@/components/deploy/DeployTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Share2, ArrowLeft } from "lucide-react";

export default function DashboardPage() {
  const t = useTranslations();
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

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <a href="wizard" className="flex items-center gap-1 text-sm text-stone-500 hover:text-stone-900 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            {t("dashboard.backToWizard")}
          </a>
          <button onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-stone-300 hover:bg-stone-100 transition-colors">
            <Share2 className="w-4 h-4" />
            {t("common.share")}
          </button>
        </div>

        <Tabs defaultValue="simulation" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="simulation">{t("deploy.tabSimulation")}</TabsTrigger>
            <TabsTrigger value="deploy">{t("deploy.tabLiveTest")}</TabsTrigger>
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
              </div>
            </div>
          </TabsContent>

          <TabsContent value="deploy">
            <DeployTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
