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

        <h2 className="text-2xl font-bold text-stone-900 mb-2">
          {steps[wizardStep - 1].title}
        </h2>
        <p className="text-stone-500 mb-8">{steps[wizardStep - 1].desc}</p>

        {wizardStep === 1 && <ScenarioSelector />}
        {wizardStep === 2 && <WorkloadConfig />}
        {wizardStep === 3 && <FeatureToggle />}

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
