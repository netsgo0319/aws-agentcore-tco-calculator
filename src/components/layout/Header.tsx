"use client";

import { useTranslations, useLocale } from "next-intl";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { Zap } from "lucide-react";

export function Header() {
  const t = useTranslations("common");
  const locale = useLocale();

  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <a href={`/${locale}`} className="flex items-center gap-2 text-stone-900 hover:text-stone-600 transition-colors group">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 text-white group-hover:from-emerald-600 group-hover:to-emerald-700 transition-all">
            <Zap className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight">
            AgentCore <span className="font-normal text-stone-500">TCO</span>
          </span>
        </a>
        <LocaleSwitcher />
      </div>
    </header>
  );
}
