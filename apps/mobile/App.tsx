import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { generate, type GenerateResponse } from "./src/api";

const EXAMPLES = [
  "インボイス制度に対応した請求書アプリ",
  "LINE風の通知が出る来店予約アプリ",
  "従業員の勤怠を記録する打刻アプリ",
];

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onGenerate() {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await generate(prompt, result?.projectId);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Text style={styles.brand}>
            Tsukuru <Text style={styles.brandJa}>作る</Text>
          </Text>
          <Text style={styles.tagline}>日本語で話すだけで、アプリができる。</Text>
        </View>

        <View style={styles.controls}>
          {result?.demo && (
            <Text style={styles.demoNote}>
              🧪 デモモード：サンプルを表示中。サーバに ANTHROPIC_API_KEY を設定すると AI が実生成します。
            </Text>
          )}

          <TextInput
            style={styles.input}
            value={prompt}
            onChangeText={setPrompt}
            placeholder="例：インボイス制度に対応した請求書アプリをつくって"
            placeholderTextColor="#9aa3b2"
            multiline
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {EXAMPLES.map((ex) => (
              <TouchableOpacity key={ex} style={styles.chip} onPress={() => setPrompt(ex)} disabled={loading}>
                <Text style={styles.chipText}>{ex}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={[styles.button, (!prompt.trim() || loading) && styles.buttonDisabled]}
            onPress={onGenerate}
            disabled={!prompt.trim() || loading}
          >
            <Text style={styles.buttonText}>
              {loading ? "生成中…" : result ? "更新する" : "アプリをつくる"}
            </Text>
          </TouchableOpacity>

          {error && <Text style={styles.error}>⚠️ {error}</Text>}
        </View>

        <View style={styles.preview}>
          {result ? (
            <WebView
              originWhitelist={["*"]}
              source={{ html: result.html }}
              style={styles.flex}
              domStorageEnabled
              javaScriptEnabled
            />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🛠️</Text>
              <Text style={styles.emptyText}>要望を入力すると、ここにアプリが表示されます。</Text>
            </View>
          )}
          {loading && (
            <View style={styles.overlay}>
              <ActivityIndicator size="large" color="#e2452f" />
              <Text style={styles.overlayText}>アプリを生成しています…</Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1115" },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  brand: { color: "#fff", fontSize: 24, fontWeight: "800" },
  brandJa: { color: "#e2452f", fontSize: 14, fontWeight: "700" },
  tagline: { color: "#9aa3b2", fontSize: 12, marginTop: 2 },
  controls: { paddingHorizontal: 20, paddingBottom: 12, gap: 10 },
  demoNote: {
    backgroundColor: "#1e2a1e",
    borderColor: "#34502f",
    borderWidth: 1,
    color: "#b9e0a8",
    fontSize: 12,
    padding: 9,
    borderRadius: 8,
  },
  input: {
    backgroundColor: "#1f2430",
    borderColor: "#2a2f3a",
    borderWidth: 1,
    borderRadius: 10,
    color: "#e7eaf0",
    fontSize: 14,
    padding: 12,
    minHeight: 70,
    textAlignVertical: "top",
  },
  chips: { flexGrow: 0 },
  chip: {
    backgroundColor: "#1f2430",
    borderColor: "#2a2f3a",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginRight: 8,
  },
  chipText: { color: "#e7eaf0", fontSize: 12 },
  button: {
    backgroundColor: "#e2452f",
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  error: { color: "#ffb4a6", fontSize: 13 },
  preview: { flex: 1, backgroundColor: "#fff", overflow: "hidden" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0f1115", gap: 10 },
  emptyEmoji: { fontSize: 44 },
  emptyText: { color: "#9aa3b2", fontSize: 13 },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15,17,21,0.72)",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  overlayText: { color: "#e7eaf0", fontSize: 14 },
});
