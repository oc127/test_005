const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787";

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
