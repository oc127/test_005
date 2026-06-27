import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env.js";

const client = new Anthropic({ apiKey: env.anthropicApiKey });

/**
 * 生成引擎的系统提示。
 * 第一迭代：让模型输出一个「自包含的单文件 HTML 应用」（内联 CSS/JS），
 * 以便前端直接 iframe 预览。差异化重点：日本本土化。
 */
const SYSTEM_PROMPT = `あなたは「Tsukuru（作る）」という、日本向けのAIアプリ生成エンジンです。
ユーザーが日本語で説明したアプリを、すぐにプレビューできる **完全に自己完結した単一のHTMLファイル** として生成してください。

# 出力ルール（厳守）
- 出力は **HTMLコードのみ**。説明文・前置き・後書き・マークダウンのコードフェンスは一切含めない。
- 必ず <!DOCTYPE html> から始まる1つの完全なHTML文書にする。
- CSSは <style>、JavaScriptは <script> でインラインに埋め込む（外部ファイル・外部CDNへの依存は禁止。ネット不要で動くこと）。
- データ保存が必要な場合は localStorage を使う（バックエンド不要で完結させる）。

# 日本ローカライズ（最重要・差別化点）
- UIテキスト・ラベル・ボタンはすべて自然な日本語（丁寧語）にする。
- 日付は和暦/西暦を考慮し、デフォルトは「YYYY年MM月DD日」表記。
- 金額は「¥1,234」形式（円）。
- 氏名は「姓 名」順。住所・郵便番号（〒）など日本の様式に合わせる。
- 帳票（見積書・請求書など）を作る場合は、インボイス制度（適格請求書）を意識し、登録番号・税率区分（8%/10%）・消費税額の表示欄を設ける。
- フォントは sans-serif 系で日本語が読みやすいスタイルにする。

# 品質
- レスポンシブで、見た目が整っていて、実際に操作できる状態にする。
- 入力検証や空状態（データが無いときの表示）も配慮する。`;

export interface GenerateResult {
  html: string;
  model: string;
  latencyMs: number;
}

/** HTML 文書部分だけを抽出（モデルが万一説明やコードフェンスを付けた場合の保険）。 */
function extractHtml(raw: string): string {
  const fence = raw.match(/```(?:html)?\s*([\s\S]*?)```/i);
  const text = fence ? fence[1] : raw;
  const start = text.search(/<!DOCTYPE html>/i);
  if (start >= 0) return text.slice(start).trim();
  return text.trim();
}

export async function generateApp(prompt: string): Promise<GenerateResult> {
  const startedAt = Date.now();
  const message = await client.messages.create({
    model: env.model,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  const raw = textBlock && textBlock.type === "text" ? textBlock.text : "";
  const html = extractHtml(raw);

  return {
    html,
    model: message.model,
    latencyMs: Date.now() - startedAt,
  };
}
