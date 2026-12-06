#!/usr/bin/env bash
# Обновление сервера: забрать новую версию из GitHub и пересобрать
set -e
cd "$(dirname "$0")/.."
git pull
docker compose up -d --build
docker image prune -f
