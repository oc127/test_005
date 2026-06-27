#!/usr/bin/env bash
# Prisma のエンジンバイナリを取得するスクリプト。
#
# なぜ必要か：このリポジトリの実行環境ではアウトバウンド通信がプロキシ経由になり、
# Prisma 内蔵のダウンローダ（undici）がプロキシ越しの大容量DLで ECONNRESET になる。
# 一方 curl はプロキシCAを使えば問題なくDLできるため、curl で取得して
# 環境変数で Prisma にバイナリの場所を教える（generate/実行時のDLを回避）。
#
# 通常の環境では本スクリプトは不要（pnpm install の postinstall が自動でDLする）。
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="$HERE/../engines"
CACERT="${CCR_CA_BUNDLE:-/root/.ccr/ca-bundle.crt}"

# エンジンのコミットハッシュ（@prisma/engines-version と一致させる）
HASH="$(node -e "const v=require('@prisma/engines-version').enginesVersion; console.log(v.split('.').pop())" 2>/dev/null || true)"
if [ -z "${HASH:-}" ]; then
  HASH="$(find ../../node_modules/.pnpm -path '*engines-version*/package.json' 2>/dev/null | head -1 \
    | xargs -I{} node -e "console.log(require('{}').version.split('.').pop())")"
fi
echo "engines commit: $HASH"

# libssl バージョンからターゲットを決定
if ls /usr/lib/*/libssl.so.3 >/dev/null 2>&1; then
  TARGET="debian-openssl-3.0.x"
else
  TARGET="debian-openssl-1.1.x"
fi
echo "binary target: $TARGET"

BASE="https://binaries.prisma.sh/all_commits/$HASH/$TARGET"
mkdir -p "$DEST"

fetch() {
  local name="$1"
  echo "downloading $name ..."
  local cacert_opt=""
  [ -f "$CACERT" ] && cacert_opt="--cacert $CACERT"
  # shellcheck disable=SC2086
  curl -fsSL $cacert_opt "$BASE/$name.gz" -o "$DEST/$name.gz"
  gunzip -f "$DEST/$name.gz"
  chmod +x "$DEST/$name" 2>/dev/null || true
}

fetch "libquery_engine.so.node"
fetch "schema-engine"

echo "done -> $DEST"
ls -la "$DEST"
