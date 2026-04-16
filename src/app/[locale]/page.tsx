import { useTranslations, useLocale } from "next-intl";
import { Header } from "@/components/layout/Header";
import {
  Server,
  DollarSign,
  Users,
  BarChart3,
  Shield,
  Brain,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function LandingPage() {
  const t = useTranslations();
  const locale = useLocale();
  const isKo = locale === "ko";

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-sm font-medium mb-6">
          <CheckCircle2 className="w-4 h-4" />
          {isKo ? "AWS AgentCore 공식 가격 기반" : "Based on official AWS AgentCore pricing"}
        </div>
        <h2 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
          {isKo ? (
            <>
              AI 에이전트 운영,<br />
              <span className="text-emerald-600">정말 직접 만드는 게 쌀까요?</span>
            </>
          ) : (
            <>
              Running AI Agents:<br />
              <span className="text-emerald-600">Is self-managed really cheaper?</span>
            </>
          )}
        </h2>
        <p className="mt-6 text-lg text-stone-600 max-w-2xl mx-auto leading-relaxed">
          {isKo
            ? "세션 관리, 메모리, 관측성, 보안... 인프라 비용만 보면 EKS/ECS/EC2가 싸 보이지만, 숨은 비용까지 포함하면 이야기가 달라집니다. 직접 시뮬레이션해보세요."
            : "Session management, memory, observability, security... Infrastructure costs alone make EKS/ECS/EC2 look cheaper, but the full picture tells a different story. Simulate it yourself."}
        </p>
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href="wizard"
            className="inline-flex items-center gap-2 px-8 py-3.5 text-base font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors shadow-lg shadow-stone-900/20"
          >
            {t("common.startWizard")}
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* What we compare */}
      <section className="max-w-5xl mx-auto px-6 pb-16">
        <h3 className="text-center text-sm font-semibold text-stone-400 uppercase tracking-wider mb-8">
          {isKo ? "비교 대상" : "What We Compare"}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: "AgentCore", desc: isKo ? "AWS 관리형" : "AWS Managed", color: "bg-emerald-50 border-emerald-200 text-emerald-700" },
            { name: "EKS", desc: isKo ? "Kubernetes" : "Kubernetes", color: "bg-blue-50 border-blue-200 text-blue-700" },
            { name: "ECS", desc: isKo ? "Fargate 컨테이너" : "Fargate Containers", color: "bg-violet-50 border-violet-200 text-violet-700" },
            { name: "EC2", desc: isKo ? "직접 서버 관리" : "Self-managed Servers", color: "bg-red-50 border-red-200 text-red-700" },
          ].map((item) => (
            <div key={item.name} className={`p-4 rounded-xl border-2 text-center ${item.color}`}>
              <p className="text-lg font-bold">{item.name}</p>
              <p className="text-xs mt-1 opacity-70">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hidden costs section */}
      <section className="bg-white border-y border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <h3 className="text-2xl font-bold text-stone-900 text-center mb-3">
            {isKo ? "겉으로 보이지 않는 비용들" : "The Hidden Costs You Don't See"}
          </h3>
          <p className="text-stone-500 text-center mb-10 max-w-xl mx-auto">
            {isKo
              ? "AgentCore가 제공하는 기능을 직접 구축하면 이만큼의 추가 비용이 발생합니다"
              : "Building what AgentCore provides out-of-the-box costs this much extra"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Users, title: isKo ? "세션 관리" : "Session Management", desc: isKo ? "Redis/DynamoDB + 상태 라우팅 로직 + microVM 격리" : "Redis/DynamoDB + state routing + microVM isolation" },
              { icon: Brain, title: isKo ? "메모리 관리" : "Memory Management", desc: isKo ? "벡터 DB + 임베딩 파이프라인 + 시맨틱 검색" : "Vector DB + embedding pipeline + semantic search" },
              { icon: Server, title: isKo ? "도구 오케스트레이션" : "Tool Orchestration", desc: isKo ? "API Gateway + Lambda + MCP 변환 + 에러 핸들링" : "API Gateway + Lambda + MCP conversion + error handling" },
              { icon: BarChart3, title: isKo ? "관측성" : "Observability", desc: isKo ? "OpenTelemetry + 커스텀 대시보드 + 트레이싱" : "OpenTelemetry + custom dashboards + tracing" },
              { icon: Shield, title: isKo ? "보안/정책" : "Security/Policy", desc: isKo ? "Cedar 접근 제어 + 감사 로그 + 자격 증명 관리" : "Cedar access control + audit logs + credential management" },
              { icon: DollarSign, title: isKo ? "DevOps 인건비" : "DevOps Labor", desc: isKo ? "구축 2~4개월 + 월 20~80시간 운영" : "2-4 months to build + 20-80 hrs/month to operate" },
            ].map((item) => (
              <div key={item.title} className="p-5 rounded-xl border border-stone-200 bg-stone-50">
                <item.icon className="w-5 h-5 text-stone-400 mb-3" />
                <h4 className="font-semibold text-stone-900 mb-1">{item.title}</h4>
                <p className="text-sm text-stone-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h3 className="text-2xl font-bold text-stone-900 text-center mb-10">
          {isKo ? "3단계로 비교하세요" : "Compare in 3 Steps"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: "01", title: isKo ? "시나리오 선택" : "Select Scenario", desc: isKo ? "8가지 AI 에이전트 시나리오 중 선택하거나 직접 구성" : "Choose from 8 AI agent scenarios or configure your own" },
            { step: "02", title: isKo ? "파라미터 조정" : "Adjust Parameters", desc: isKo ? "사용자 수, 세션, 기능을 슬라이더로 실시간 조정" : "Adjust users, sessions, features with real-time sliders" },
            { step: "03", title: isKo ? "비용 비교 확인" : "Compare Costs", desc: isKo ? "AgentCore vs EKS/ECS/EC2 비용을 차트와 숫자로 비교" : "Compare AgentCore vs EKS/ECS/EC2 with charts and numbers" },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-stone-900 text-white font-bold text-sm mb-4">
                {item.step}
              </div>
              <h4 className="font-semibold text-stone-900 mb-2">{item.title}</h4>
              <p className="text-sm text-stone-500">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <a
            href="wizard"
            className="inline-flex items-center gap-2 px-8 py-3.5 text-base font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors"
          >
            {t("common.startWizard")}
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-400">
        {isKo
          ? "AWS 공식 가격 기반 시뮬레이션입니다. 실제 비용은 사용 패턴에 따라 달라질 수 있습니다."
          : "Simulation based on official AWS pricing. Actual costs may vary based on usage patterns."}
      </footer>
    </div>
  );
}
