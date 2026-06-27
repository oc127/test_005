import { randomUUID } from "node:crypto";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { z } from "zod";
import { prisma } from "@tsukuru/db";
import { env } from "./env.js";
import { generateApp } from "./generator.js";
import { pickDemo } from "./demo/index.js";

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });

// DB が使えるか（マイグレーション/接続失敗時はデモが止まらないよう永続化を任意化）
let dbReady = false;
prisma
  .$connect()
  .then(() => {
    dbReady = true;
    app.log.info("database connected");
  })
  .catch((err: unknown) => app.log.warn({ err }, "DB に接続できません。永続化なしで継続します。"));

app.get("/health", async () => ({
  ok: true,
  service: "tsukuru-api",
  mode: env.demo ? "demo" : "live",
  model: env.model,
  db: dbReady,
}));

const generateBody = z.object({
  prompt: z.string().min(1, "プロンプトを入力してください").max(4000),
  projectId: z.string().optional(),
});

app.post("/generate", async (request, reply) => {
  const parsed = generateBody.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: parsed.error.issues[0]?.message ?? "不正なリクエスト" });
  }
  const { prompt } = parsed.data;

  // --- 永続化（ベストエフォート：DB が無くても生成は動く） ---
  let projectId = parsed.data.projectId;
  if (dbReady && !projectId) {
    try {
      projectId = (await prisma.project.create({ data: {} })).id;
    } catch (err) {
      app.log.warn({ err }, "project 作成に失敗（永続化スキップ）");
    }
  }
  projectId ??= `local-${randomUUID()}`;

  let generationId = `local-${randomUUID()}`;
  if (dbReady && !projectId.startsWith("local-")) {
    try {
      generationId = (await prisma.generation.create({ data: { prompt, projectId, status: "pending" } })).id;
    } catch (err) {
      app.log.warn({ err }, "generation 作成に失敗（永続化スキップ）");
    }
  }

  // --- 生成 ---
  try {
    const startedAt = Date.now();
    let html: string;
    let model: string;

    if (env.demo) {
      const picked = pickDemo(prompt);
      html = picked.html;
      model = `demo:${picked.label}`;
    } else {
      const result = await generateApp(prompt);
      html = result.html;
      model = result.model;
    }
    const latencyMs = Date.now() - startedAt;

    if (dbReady && !generationId.startsWith("local-")) {
      await prisma.generation
        .update({ where: { id: generationId }, data: { status: "succeeded", html, model, latencyMs } })
        .catch((err: unknown) => app.log.warn({ err }, "generation 更新失敗"));
      await prisma.project
        .update({ where: { id: projectId }, data: { latestHtml: html } })
        .catch((err: unknown) => app.log.warn({ err }, "project 更新失敗"));
    }

    return { generationId, projectId, html, model, latencyMs, demo: env.demo };
  } catch (err) {
    const messageText = err instanceof Error ? err.message : String(err);
    app.log.error({ err }, "生成に失敗しました");
    if (dbReady && !generationId.startsWith("local-")) {
      await prisma.generation
        .update({ where: { id: generationId }, data: { status: "failed", error: messageText } })
        .catch(() => undefined);
    }
    return reply.status(502).send({ error: "生成に失敗しました", detail: messageText, projectId });
  }
});

app.get("/projects/:id/generations", async (request, reply) => {
  if (!dbReady) return reply.status(503).send({ error: "履歴は DB 接続時のみ利用できます" });
  const { id } = request.params as { id: string };
  return prisma.generation.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    select: { id: true, prompt: true, status: true, model: true, latencyMs: true, createdAt: true },
  });
});

app
  .listen({ port: env.port, host: "0.0.0.0" })
  .then(() => app.log.info(`Tsukuru API listening on :${env.port} (mode=${env.demo ? "demo" : "live"})`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
