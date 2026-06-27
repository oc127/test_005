import Constants from "expo-constants";

/**
 * API のベースURLを解決する。
 * 実機(Expo Go)では localhost は端末自身を指してしまうため、
 * Metro が出している開発マシンのIP(hostUri)から API ホストを推定する。
 * 本番では app.json の extra.apiBaseUrl を実際のサーバに設定する。
 */
function resolveBaseUrl(): string {
  const extra = (Constants.expoConfig?.extra ?? {}) as { apiBaseUrl?: string };
  const configured = extra.apiBaseUrl;
  const hostUri = Constants.expoConfig?.hostUri; // 例: "192.168.1.10:8081"

  if (hostUri && (!configured || configured.includes("localhost"))) {
    const host = hostUri.split(":")[0];
    return `http://${host}:8787`;
  }
  return configured ?? "http://localhost:8787";
}

export const API_BASE_URL = resolveBaseUrl();

export interface GenerateResponse {
  generationId: string;
  projectId: string;
  html: string;
  model: string;
  latencyMs: number;
  demo?: boolean;
}

export async function generate(prompt: string, projectId?: string): Promise<GenerateResponse> {
  const res = await fetch(`${API_BASE_URL}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, projectId }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
    throw new Error(data.detail ?? data.error ?? `生成に失敗しました (HTTP ${res.status})`);
  }
  return res.json();
}
