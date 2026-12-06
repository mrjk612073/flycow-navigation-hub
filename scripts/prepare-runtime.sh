#!/bin/bash
# 生成预构建运行时：dist/ + 仅生产依赖的 node_modules/
# 供 deploy/Dockerfile 与 fpk 打包使用，避免安装时现场 npm ci / 编译。
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUNTIME="$ROOT/deploy/runtime"
rm -rf "$RUNTIME"
mkdir -p "$RUNTIME"

echo "=== 构建前后端 ==="
cd "$ROOT"
npm ci
NODE_ENV=production npx nest build
NODE_ENV=production npx vite build --config vite.config.ts

echo "=== 准备生产依赖 ==="
mkdir -p "$RUNTIME"
cp -a "$ROOT/dist" "$RUNTIME/dist"
cp "$ROOT/package.json" "$ROOT/package-lock.json" "$ROOT/VERSION" "$RUNTIME/"
cd "$RUNTIME"
npm pkg delete scripts.postinstall scripts.prepare || true
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
echo "完成：$RUNTIME"
