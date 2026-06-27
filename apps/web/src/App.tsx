import { useState } from "react";
import { generate } from "./api";

const EXAMPLES = [
  "インボイス制度に対応した見積書・請求書の作成アプリ",
  "LINE風の通知が出る来店予約・顧客管理アプリ",
  "従業員の勤怠（出勤・退勤）を記録する打刻アプリ",
];

export function App() {
  const [prompt, setPrompt] = useState("");
  const [html, setHtml] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ model: string; latencyMs: number; demo?: boolean } | null>(null);

  async function onGenerate() {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await generate(prompt, projectId);
      setHtml(res.html);
      setProjectId(res.projectId);
      setMeta({ model: res.model, latencyMs: res.latencyMs, demo: res.demo });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Cmd/Ctrl + Enter で生成
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void onGenerate();
    }
  }

  return (
    <div className="app">
      <aside className="panel">
        <header className="brand">
          <h1>Tsukuru<span>作る</span></h1>
          <p className="tagline">日本語で話すだけで、アプリができる。</p>
        </header>

        {meta?.demo && (
          <div className="demo-note">
            🧪 デモモード：サンプルを表示中。<code>ANTHROPIC_API_KEY</code> 設定で AI が実生成します。
          </div>
        )}

        <label className="field-label" htmlFor="prompt">
          どんなアプリをつくりますか？
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="例：インボイス制度に対応した請求書アプリをつくって"
          rows={5}
        />

        <button className="generate-btn" onClick={() => void onGenerate()} disabled={loading || !prompt.trim()}>
          {loading ? "生成中…" : projectId ? "更新する" : "アプリをつくる"}
        </button>
        <p className="hint">⌘/Ctrl + Enter でも生成できます</p>

        <div className="examples">
          <p className="examples-title">サンプル</p>
          {EXAMPLES.map((ex) => (
            <button key={ex} className="example-chip" onClick={() => setPrompt(ex)} disabled={loading}>
              {ex}
            </button>
          ))}
        </div>

        {error && <div className="error">⚠️ {error}</div>}
        {meta && !error && (
          <div className="meta">
            モデル: {meta.model} ／ {Math.round(meta.latencyMs / 100) / 10}秒
          </div>
        )}
      </aside>

      <main className="preview">
        {/* allow-same-origin: 生成アプリが localStorage 等を使えるように（プレビュー用途）。
            将来的には別オリジンに隔離してより厳格にサンドボックス化する想定。 */}
        {html ? (
          <iframe
            className="preview-frame"
            title="プレビュー"
            srcDoc={html}
            sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
          />
        ) : (
          <div className="empty">
            <div className="empty-inner">
              <div className="empty-emoji">🛠️</div>
              <p>左で要望を入力すると、ここにアプリが表示されます。</p>
            </div>
          </div>
        )}
        {loading && (
          <div className="overlay">
            <div className="spinner" />
            <p>アプリを生成しています…</p>
          </div>
        )}
      </main>
    </div>
  );
}
