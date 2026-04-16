"use client";

import { useTranslations } from "next-intl";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function Header() {
  const t = useTranslations("common");

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-stone-900">{t("title")}</h1>
        <LocaleSwitcher />
      </div>
    </header>
  );
}
