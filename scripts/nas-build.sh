#!/bin/bash
# NAS 上构建导航页 1.0.22 镜像（在飞牛终端里执行）
# 用法：curl -sL <raw 地址>/scripts/nas-build.sh | bash
# 日志：/vol1/docker/cn-build.log

LOG=/vol1/docker/cn-build.log
TAG=registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.22
ARCHIVE="https://gitee.com/murong-junkun/flycow-navigation-hub/repository/archive/master.tar.gz"
WORK=/vol1/docker/cn-1015

mkdir -p /vol1/docker

{
  echo "== start $(date '+%F %T')"
  echo "-- disk: $(df -h /vol1 | tail -n 1)"

  rm -rf "$WORK"
  mkdir -p "$WORK"
  cd "$WORK" || exit 1

  echo "-- downloading source"
  curl -sL -o src.tar.gz "$ARCHIVE"
  echo "-- archive bytes: $(stat -c%s src.tar.gz 2>/dev/null)"

  tar xzf src.tar.gz --strip-components=1 || { echo "!! tar failed"; exit 1; }
  echo "-- files: $(ls | wc -l)"
  echo "-- version file: $(cat VERSION 2>/dev/null)"
  echo "-- has Dockerfile: $([ -f deploy/Dockerfile ] && echo yes || echo no)"

  echo "-- docker build starts"
  docker build -f deploy/Dockerfile -t "$TAG" .
  RC=$?
  echo "== docker build exit=$RC"

  if [ $RC -eq 0 ]; then
    docker images | grep compass-nav
    echo "== BUILD_OK"
  else
    echo "== BUILD_FAILED"
  fi
  echo "== end $(date '+%F %T')"
} > "$LOG" 2>&1

tail -n 3 "$LOG"
