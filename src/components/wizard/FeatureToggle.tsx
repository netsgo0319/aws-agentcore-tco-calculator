"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useSimulationStore } from "@/store/simulation";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { HelpCircle } from "lucide-react";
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

const FEATURE_TOOLTIPS: Record<keyof FeatureFlags, { ko: string; en: string }> = {
  sessionManagement: {
    ko: "사용자별 대화 세션을 격리하고 상태를 유지합니다. 동시에 여러 사용자가 에이전트를 사용할 때 필수입니다.",
    en: "Isolate and maintain state per user session. Essential when multiple users use the agent concurrently.",
  },
  shortTermMemory: {
    ko: "현재 대화 내에서 이전 턴의 맥락을 기억합니다. 멀티턴 대화에 필요합니다.",
    en: "Remember context from previous turns within the current conversation. Required for multi-turn dialogue.",
  },
  longTermMemory: {
    ko: "세션이 끝나도 사용자 선호도, 과거 대화 내용을 기억합니다. 개인화된 경험에 필요합니다.",
    en: "Persist user preferences and past conversations across sessions. Needed for personalized experiences.",
  },
  gateway: {
    ko: "에이전트가 외부 API, 데이터베이스, 도구를 호출할 수 있게 합니다. 단순 QA가 아닌 대부분의 에이전트에 필요합니다.",
    en: "Enable the agent to call external APIs, databases, and tools. Required for most agents beyond simple Q&A.",
  },
  observability: {
    ko: "에이전트의 동작을 추적, 로깅, 모니터링합니다. 디버깅과 성능 최적화에 필요합니다.",
    en: "Trace, log, and monitor agent behavior. Essential for debugging and performance optimization.",
  },
  policyEngine: {
    ko: "에이전트가 어떤 도구를 쓸 수 있는지, 어떤 데이터에 접근할 수 있는지 제어합니다. 엔터프라이즈 보안에 필요합니다.",
    en: "Control which tools and data the agent can access. Required for enterprise security and compliance.",
  },
  codeInterpreter: {
    ko: "에이전트가 Python 코드를 안전한 샌드박스에서 실행할 수 있습니다. 데이터 분석, 코드 생성에 필요합니다.",
    en: "Let the agent execute Python code in a secure sandbox. Needed for data analysis and code generation.",
  },
  evaluations: {
    ko: "에이전트 응답의 품질을 자동으로 평가합니다. 프로덕션에서 품질 모니터링에 필요합니다.",
    en: "Automatically evaluate the quality of agent responses. Needed for quality monitoring in production.",
  },
};

function Tooltip({ text, visible }: { text: string; visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="absolute right-0 top-full mt-2 z-50 w-72 p-3 text-xs text-stone-700 bg-white rounded-lg border border-stone-200 shadow-lg leading-relaxed">
      {text}
    </div>
  );
}

export function FeatureToggle() {
  const t = useTranslations("features");
  const locale = useLocale();
  const { features, setFeatures } = useSimulationStore();
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  return (
    <div className="space-y-3 max-w-lg">
      {FEATURE_KEYS.map((key) => (
        <div key={key} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-stone-50 transition-colors">
          <div className="flex items-center gap-2 relative">
            <Label htmlFor={key} className="text-sm font-medium text-stone-700 cursor-pointer">
              {t(key)}
            </Label>
            <button
              type="button"
              className="text-stone-400 hover:text-stone-600 transition-colors"
              onMouseEnter={() => setActiveTooltip(key)}
              onMouseLeave={() => setActiveTooltip(null)}
              onClick={() => setActiveTooltip(activeTooltip === key ? null : key)}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
            <Tooltip
              text={locale === "ko" ? FEATURE_TOOLTIPS[key].ko : FEATURE_TOOLTIPS[key].en}
              visible={activeTooltip === key}
            />
          </div>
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
