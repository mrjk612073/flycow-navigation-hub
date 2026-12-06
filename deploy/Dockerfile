# 快速安装：只复制预构建产物与生产依赖，不再现场 npm ci / 编译
# 构建前需先执行 scripts/prepare-runtime.sh 生成 deploy/runtime/
ARG NODE_IMAGE=docker.m.daocloud.io/library/node:22-slim
FROM ${NODE_IMAGE}

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl tini ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY deploy/runtime/dist ./dist
COPY deploy/runtime/node_modules ./node_modules
COPY deploy/runtime/package.json ./package.json
COPY deploy/runtime/VERSION ./VERSION

ENV DATA_DIR=/app/data \
    SERVER_HOST=0.0.0.0 \
    SERVER_PORT=3002 \
    PORT=3002 \
    NODE_ENV=production

RUN mkdir -p /app/data && chown -R node:node /app
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS "http://localhost:3002/" > /dev/null || exit 1
EXPOSE 3002
USER node
VOLUME ["/app/data"]
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/server/main.js"]
