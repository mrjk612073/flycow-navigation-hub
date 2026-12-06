# 复用 NAS 上已有的 compass-nav 镜像，只覆盖为新版预构建产物。
ARG BASE=registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.26
FROM ${BASE}

COPY runtime/dist /app/dist
COPY runtime/node_modules /app/node_modules
COPY runtime/package.json /app/package.json
COPY runtime/VERSION /app/VERSION
