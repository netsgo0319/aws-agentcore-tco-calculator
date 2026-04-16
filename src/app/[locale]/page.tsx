import { useTranslations } from "next-intl";
import { Header } from "@/components/layout/Header";

export default function LandingPage() {
  const t = useTranslations();

  return (
    <div className="min-h-screen bg-stone-50">
      <Header />
      <main className="max-w-4xl mx-auto px-6 pt-24 pb-16 text-center">
        <h2 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
          {t("common.title")}
        </h2>
        <p className="mt-4 text-lg text-stone-600">{t("common.subtitle")}</p>
        <div className="mt-10">
          <a
            href="wizard"
            className="inline-flex items-center px-6 py-3 text-base font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 transition-colors"
          >
            {t("common.startWizard")}
          </a>
        </div>
      </main>
    </div>
  );
}
