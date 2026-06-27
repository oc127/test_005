# Tsukuru（作る）

> 日本本土化的对话式 AI 全栈应用生成平台
> A Japan-localized, conversational AI full-stack app builder.

用日语描述需求 → AI 生成可预览的应用。对标 Base44 / Lovable，但护城河押在**深度日本本土化**（インボイス制度合规开票、freee / マネーフォワード 记账、PayPay / コンビニ払い、LINE 集成、数据驻留日本）。

完整产品与市场策略见计划文件（`base44-purring-flame.md`）。

---

## 现状（第一个编码迭代）

打通主链路：**对话输入 → 后端调用 Claude → 生成单文件应用 → 前端 iframe 实时预览**，并把每次生成持久化到 PostgreSQL。

> 本迭代是地基。本地化集成、计费、部署、模板库、源码导出在后续迭代。

## 架构

```
tsukuru/
├── apps/
│   ├── web/      # React + Vite + TS，日语原生聊天界面 + 预览
│   └── api/      # Fastify + TS，/generate 调用 Claude，Prisma 持久化
├── packages/
│   └── db/       # Prisma schema（User / Project / Generation）
└── docker-compose.yml  # 本地 PostgreSQL
```

## 技术栈

- 前端：React 18 + Vite + TypeScript
- 后端：Node + Fastify + TypeScript
- 数据库：PostgreSQL + Prisma ORM
- 生成模型：Claude（`claude-opus-4-8`，可切 sonnet），预留日本本地模型位
- 包管理：pnpm workspaces

## 本地启动

前置：Node ≥ 20、pnpm、Docker。

```bash
# 1. 安装依赖
pnpm install

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，填入 ANTHROPIC_API_KEY

# 3. 起本地数据库
pnpm db:up

# 4. 数据库就绪：拉取 Prisma 引擎 + 生成 client + 建表（一步到位）
pnpm db:setup
#   等价于： pnpm db:engines && pnpm db:generate && pnpm db:push

# 5. 起前后端（并行）
pnpm dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:8787 （健康检查 `GET /health`）

### Prisma 引擎说明（重要）

本仓库的执行环境出站流量走代理，Prisma 自带的引擎下载器（undici）在代理下会 `ECONNRESET`。
因此 `pnpm db:engines` 改用 **curl** 下载引擎二进制到 `packages/db/engines/`（已 gitignore），
再通过环境变量让 Prisma 使用本地引擎（见 `packages/db/scripts/`）。
**普通联网环境**下可跳过此步，直接 `pnpm db:generate`（Prisma 会自动下载引擎）。

## 环境变量

见 `.env.example`。关键项：`DATABASE_URL`、`ANTHROPIC_API_KEY`、`TSUKURU_MODEL`、`API_PORT`、`VITE_API_BASE_URL`。
