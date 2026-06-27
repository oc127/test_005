import { invoiceHtml } from "./invoice.js";
import { reservationHtml } from "./reservation.js";
import { genericHtml } from "./generic.js";

/**
 * デモモード用：プロンプトのキーワードから事前生成サンプルを選ぶ。
 * APIキーが無い環境でも UI/フローを体験できるようにするためのもの。
 */
export function pickDemo(prompt: string): { html: string; label: string } {
  const p = prompt.toLowerCase();
  const has = (...kw: string[]) => kw.some((k) => p.includes(k.toLowerCase()));

  if (has("請求", "見積", "インボイス", "invoice", "適格")) {
    return { html: invoiceHtml, label: "invoice" };
  }
  if (has("予約", "顧客", "来店", "サロン", "美容", "reservation", "booking", "line")) {
    return { html: reservationHtml, label: "reservation" };
  }
  return { html: genericHtml, label: "generic" };
}
