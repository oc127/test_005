import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`環境変数 ${name} が設定されていません (missing env var ${name})`);
  return v;
}

export const env = {
  port: Number(process.env.API_PORT ?? 8787),
  anthropicApiKey: required("ANTHROPIC_API_KEY"),
  model: process.env.TSUKURU_MODEL ?? "claude-opus-4-8",
  nodeEnv: process.env.NODE_ENV ?? "development",
};
