"use client";

import { useTranslations, useLocale } from "next-intl";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function Header() {
  const t = useTranslations("common");
  const locale = useLocale();

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <a href={`/${locale}`} className="text-lg font-semibold text-stone-900 hover:text-stone-600 transition-colors">
          {t("title")}
        </a>
        <LocaleSwitcher />
      </div>
    </header>
  );
}
