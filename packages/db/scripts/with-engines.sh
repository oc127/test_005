#!/usr/bin/env bash
# Prisma CLI を、curl で取得したローカルエンジンを使うように環境変数を設定して実行する。
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="$HERE/../engines"

if [ ! -f "$DEST/libquery_engine.so.node" ]; then
  echo "エンジンが見つかりません。先に 'pnpm db:engines' を実行してください。" >&2
  echo "(engines not found — run 'pnpm db:engines' first)" >&2
  exit 1
fi

export PRISMA_QUERY_ENGINE_LIBRARY="$DEST/libquery_engine.so.node"
export PRISMA_SCHEMA_ENGINE_BINARY="$DEST/schema-engine"
export PRISMA_CLI_QUERY_ENGINE_TYPE=library
exec "$@"
