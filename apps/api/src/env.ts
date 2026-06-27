import "dotenv/config";

const anthropicApiKey = process.env.ANTHROPIC_API_KEY ?? "";

// デモモード：APIキーが無い場合は自動でデモ（事前生成サンプルを返す）に切替。
// 明示的に TSUKURU_DEMO=1 でも有効化できる。
const demo = process.env.TSUKURU_DEMO === "1" || anthropicApiKey === "";

export const env = {
  port: Number(process.env.API_PORT ?? 8787),
  anthropicApiKey,
  model: process.env.TSUKURU_MODEL ?? "claude-opus-4-8",
  nodeEnv: process.env.NODE_ENV ?? "development",
  demo,
};
