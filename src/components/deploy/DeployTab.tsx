"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useDeployStore, DeployTarget } from "@/store/deploy";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Rocket,
  Square,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
} from "lucide-react";

const TARGETS: { key: DeployTarget; label: string; labelKo: string; deployTime: string }[] = [
  { key: "ecs", label: "ECS Fargate", labelKo: "ECS Fargate", deployTime: "~5 min" },
  { key: "eks", label: "EKS", labelKo: "EKS", deployTime: "~15-20 min" },
  { key: "ec2", label: "EC2", labelKo: "EC2", deployTime: "~5 min" },
];

function StatusBadge({ phase }: { phase: string }) {
  const config: Record<string, { icon: React.ReactNode; color: string; text: string }> = {
    idle: { icon: null, color: "text-stone-400", text: "Ready" },
    deploying: { icon: <Loader2 className="w-3 h-3 animate-spin" />, color: "text-blue-500", text: "Deploying..." },
    running: { icon: <Activity className="w-3 h-3 animate-pulse" />, color: "text-emerald-500", text: "Running" },
    cleaning: { icon: <Loader2 className="w-3 h-3 animate-spin" />, color: "text-amber-500", text: "Cleaning up..." },
    done: { icon: <CheckCircle2 className="w-3 h-3" />, color: "text-emerald-600", text: "Done" },
    error: { icon: <XCircle className="w-3 h-3" />, color: "text-red-500", text: "Error" },
  };
  const c = config[phase] || config.idle;
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${c.color}`}>
      {c.icon}
      {c.text}
    </span>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function DeployTab() {
  const locale = useLocale();
  const isKo = locale === "ko";
  const store = useDeployStore();
  const [isDeploying, setIsDeploying] = useState(false);

  // Timer
  useEffect(() => {
    if (store.overallPhase !== "running") return;
    const interval = setInterval(() => {
      store.setElapsedSeconds(store.elapsedSeconds + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [store.overallPhase, store.elapsedSeconds]);

  const handleDeploy = useCallback(async () => {
    if (store.selectedTargets.length === 0) return;
    setIsDeploying(true);
    store.setOverallPhase("deploying");

    for (const target of store.selectedTargets) {
      store.setPlatformStatus(target, { phase: "deploying" });
    }

    try {
      // Step 1: Deploy infrastructure
      const deployResp = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deploy", targets: store.selectedTargets }),
      });

      if (!deployResp.ok) {
        throw new Error("Deploy failed");
      }

      const { outputs } = await deployResp.json();

      // Extract endpoints from CDK outputs
      const endpoints: Record<string, string> = {};
      for (const target of store.selectedTargets) {
        const stackKey = `Tco${target.charAt(0).toUpperCase() + target.slice(1)}Stack`;
        const url = outputs?.[stackKey]?.[`${stackKey.replace("Stack", "")}ServiceUrl`]
                  || outputs?.[stackKey]?.[Object.keys(outputs[stackKey] || {})[0]];
        if (url) {
          endpoints[target] = url;
          store.setPlatformStatus(target, { phase: "running", url });
        }
      }

      // Step 2: Run traffic
      store.setOverallPhase("running");
      store.setElapsedSeconds(0);

      const trafficResp = await fetch("/api/traffic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoints,
          concurrentUsers: store.concurrentUsers,
          turnsPerSession: store.turnsPerSession,
          durationMinutes: store.testDurationMinutes,
        }),
      });

      if (trafficResp.ok) {
        const { results } = await trafficResp.json();
        for (const [platform, metrics] of Object.entries(results as Record<string, any>)) {
          store.updatePlatformMetrics(platform as DeployTarget, metrics);
          store.setPlatformStatus(platform as DeployTarget, { phase: "done" });
        }
      }

      store.setOverallPhase("done");
    } catch (error) {
      store.setOverallPhase("error");
      for (const target of store.selectedTargets) {
        store.setPlatformStatus(target, { phase: "error", error: String(error) });
      }
    } finally {
      setIsDeploying(false);
    }
  }, [store]);

  const handleCleanup = useCallback(async () => {
    store.setOverallPhase("cleaning");
    for (const target of store.selectedTargets) {
      store.setPlatformStatus(target, { phase: "cleaning" });
    }

    try {
      await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "destroy", targets: store.selectedTargets }),
      });
      store.reset();
    } catch {
      store.setOverallPhase("error");
    }
  }, [store]);

  const toggleTarget = (target: DeployTarget) => {
    const current = store.selectedTargets;
    if (current.includes(target)) {
      store.setSelectedTargets(current.filter((t) => t !== target));
    } else {
      store.setSelectedTargets([...current, target]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Config */}
      <div className="bg-white rounded-xl border border-stone-200 p-5">
        <h3 className="text-sm font-semibold text-stone-900 mb-4">
          {isKo ? "배포 설정" : "Deploy Configuration"}
        </h3>

        <div className="space-y-4">
          <div>
            <Label className="text-xs text-stone-500 mb-2 block">
              {isKo ? "배포 대상 선택" : "Select Targets"}
            </Label>
            <div className="flex flex-wrap gap-3">
              {TARGETS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => toggleTarget(t.key)}
                  disabled={store.overallPhase !== "idle"}
                  className={`px-4 py-2.5 rounded-lg border-2 text-sm font-medium transition-all disabled:opacity-50 ${
                    store.selectedTargets.includes(t.key)
                      ? "border-stone-900 bg-stone-900 text-white"
                      : "border-stone-200 text-stone-600 hover:border-stone-400"
                  }`}
                >
                  <div>{isKo ? t.labelKo : t.label}</div>
                  <div className="text-[10px] opacity-70 mt-0.5">
                    <Clock className="w-2.5 h-2.5 inline mr-0.5" />
                    {t.deployTime}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-stone-500">{isKo ? "테스트 기간" : "Duration"}</span>
                <span className="font-mono font-semibold">{store.testDurationMinutes}min</span>
              </div>
              <Slider
                value={[store.testDurationMinutes]}
                min={5}
                max={60}
                step={5}
                onValueChange={([v]) => store.setTestDuration(v)}
                disabled={store.overallPhase !== "idle"}
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-stone-500">{isKo ? "동시 사용자" : "Concurrent Users"}</span>
                <span className="font-mono font-semibold">{store.concurrentUsers}</span>
              </div>
              <Slider
                value={[store.concurrentUsers]}
                min={1}
                max={20}
                step={1}
                onValueChange={([v]) => store.setConcurrentUsers(v)}
                disabled={store.overallPhase !== "idle"}
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-stone-500">{isKo ? "세션당 턴" : "Turns/Session"}</span>
                <span className="font-mono font-semibold">{store.turnsPerSession}</span>
              </div>
              <Slider
                value={[store.turnsPerSession]}
                min={1}
                max={30}
                step={1}
                onValueChange={([v]) => store.setTurnsPerSession(v)}
                disabled={store.overallPhase !== "idle"}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleDeploy}
            disabled={isDeploying || store.overallPhase !== "idle" || store.selectedTargets.length === 0}
            className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Rocket className="w-4 h-4" />
            {isKo ? "배포 & 테스트 시작" : "Deploy & Start Test"}
          </button>

          {store.overallPhase === "done" && (
            <button
              onClick={handleCleanup}
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              {isKo ? "리소스 정리" : "Cleanup Resources"}
            </button>
          )}
        </div>
      </div>

      {/* Timer */}
      {store.overallPhase !== "idle" && (
        <div className="text-center text-sm text-stone-500">
          <Clock className="w-4 h-4 inline mr-1" />
          {isKo ? "경과 시간" : "Elapsed"}: {formatTime(store.elapsedSeconds)}
        </div>
      )}

      {/* Platform Status Cards */}
      {store.selectedTargets.length > 0 && store.overallPhase !== "idle" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {store.selectedTargets.map((target) => {
            const p = store.platforms[target];
            return (
              <div key={target} className="bg-white rounded-xl border border-stone-200 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold text-stone-900 uppercase">{target}</span>
                  <StatusBadge phase={p.phase} />
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-stone-500">{isKo ? "요청 수" : "Requests"}</span>
                    <span className="font-mono font-semibold">{p.metrics.requests}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">{isKo ? "평균 지연" : "Avg Latency"}</span>
                    <span className="font-mono font-semibold">{p.metrics.avgLatencyMs}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">{isKo ? "에러" : "Errors"}</span>
                    <span className={`font-mono font-semibold ${p.metrics.errorCount > 0 ? "text-red-500" : ""}`}>
                      {p.metrics.errorCount}
                    </span>
                  </div>
                </div>
                {p.error && (
                  <p className="mt-2 text-xs text-red-500 truncate">{p.error}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
