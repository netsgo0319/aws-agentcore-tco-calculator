import { KRW_PER_USD } from "./calculator/pricing";

/** Format cost: KRW(만원) for ko, USD for en */
export function fmtCost(usd: number, locale: string = "ko"): string {
  if (locale === "en") {
    return "$" + usd.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }
  const krw = usd * KRW_PER_USD;
  if (krw >= 10000) {
    return `₩${(krw / 10000).toLocaleString(undefined, { maximumFractionDigits: 0 })}만`;
  }
  return `₩${Math.round(krw).toLocaleString()}`;
}

/** Format for chart axis: locale-aware */
export function fmtCostAxis(usd: number, locale: string = "ko"): string {
  if (locale === "en") {
    if (usd >= 1000) return `$${(usd / 1000).toFixed(0)}k`;
    return `$${Math.round(usd)}`;
  }
  const krw = usd * KRW_PER_USD;
  if (krw >= 100000000) {
    return `${(krw / 100000000).toFixed(1)}억`;
  }
  if (krw >= 10000) {
    return `${(krw / 10000).toFixed(0)}만`;
  }
  return `${Math.round(krw).toLocaleString()}`;
}

/** Format for chart tooltip: locale-aware */
export function fmtCostTooltip(usd: number, locale: string = "ko"): string {
  if (locale === "en") {
    return "$" + usd.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }
  const krw = usd * KRW_PER_USD;
  return "₩" + Math.round(krw).toLocaleString();
}

/** Convert USD to display currency raw number (KRW for ko, USD for en) */
export function toDisplayCurrency(usd: number, locale: string = "ko"): number {
  if (locale === "en") return usd;
  return usd * KRW_PER_USD;
}

/** Format cost for PDF (ASCII-only, no unicode) */
export function fmtCostPdf(usd: number, locale: string = "ko"): string {
  if (locale === "en") {
    return "$" + usd.toLocaleString(undefined, { maximumFractionDigits: 0 });
  }
  const krw = usd * KRW_PER_USD;
  const man = krw / 10000;
  if (man >= 1) {
    return `KRW ${man.toLocaleString(undefined, { maximumFractionDigits: 0 })}man`;
  }
  return `KRW ${Math.round(krw).toLocaleString()}`;
}
