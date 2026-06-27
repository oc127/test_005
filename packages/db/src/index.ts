import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// この実行環境ではプロキシ越しのエンジン自動DLが失敗するため、
// curl で取得したローカルエンジン（../engines）を実行時に参照する。
// 通常環境では engines が無いので、既定の解決（.prisma/client 同梱）に委ねる。
const enginesLib = join(dirname(fileURLToPath(import.meta.url)), "..", "engines", "libquery_engine.so.node");
if (!process.env.PRISMA_QUERY_ENGINE_LIBRARY && existsSync(enginesLib)) {
  process.env.PRISMA_QUERY_ENGINE_LIBRARY = enginesLib;
}

import { PrismaClient } from "@prisma/client";

// 单例 PrismaClient，避免开发热重载时重复实例化。
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export * from "@prisma/client";
