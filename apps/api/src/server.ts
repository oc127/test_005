import Fastify from "fastify";
import cors from "@fastify/cors";
import { z } from "zod";
import { prisma } from "@tsukuru/db";
import { env } from "./env.js";
import { generateApp } from "./generator.js";

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });

// 健康检查
app.get("/health", async () => ({ ok: true, service: "tsukuru-api", model: env.model }));

const generateBody = z.object({
  prompt: z.string().min(1, "プロンプトを入力してください").max(4000),
  projectId: z.string().optional(),
});

/**
 * 主链路：対話 → 生成 → 永続化 → 返却
 * 1. （必要なら）匿名 User と Project を用意
 * 2. Generation を pending で記録
 * 3. Claude で生成
 * 4. 成否を Generation / Project に反映して返す
 */
app.post("/generate", async (request, reply) => {
  const parsed = generateBody.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: parsed.error.issues[0]?.message ?? "不正なリクエスト" });
  }
  const { prompt } = parsed.data;

  // 第一迭代：匿名ユーザーで進める（認証は後続イテレーション）
  let projectId = parsed.data.projectId;
  if (!projectId) {
    const project = await prisma.project.create({ data: {} });
    projectId = project.id;
  }

  const generation = await prisma.generation.create({
    data: { prompt, projectId, status: "pending" },
  });

  try {
    const result = await generateApp(prompt);
    await prisma.generation.update({
      where: { id: generation.id },
      data: {
        status: "succeeded",
        html: result.html,
        model: result.model,
        latencyMs: result.latencyMs,
      },
    });
    await prisma.project.update({
      where: { id: projectId },
      data: { latestHtml: result.html },
    });

    return {
      generationId: generation.id,
      projectId,
      html: result.html,
      model: result.model,
      latencyMs: result.latencyMs,
    };
  } catch (err) {
    const messageText = err instanceof Error ? err.message : String(err);
    app.log.error({ err }, "生成に失敗しました");
    await prisma.generation.update({
      where: { id: generation.id },
      data: { status: "failed", error: messageText },
    });
    return reply.status(502).send({ error: "生成に失敗しました", detail: messageText, projectId });
  }
});

// 一个项目的生成历史（埋点/迭代用）
app.get("/projects/:id/generations", async (request) => {
  const { id } = request.params as { id: string };
  return prisma.generation.findMany({
    where: { projectId: id },
    orderBy: { createdAt: "desc" },
    select: { id: true, prompt: true, status: true, model: true, latencyMs: true, createdAt: true },
  });
});

app
  .listen({ port: env.port, host: "0.0.0.0" })
  .then(() => app.log.info(`Tsukuru API listening on :${env.port}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
