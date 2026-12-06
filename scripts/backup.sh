#!/usr/bin/env bash
# Резервная копия: база (консистентная) + картинки. Копия попадает в папку backups/ рядом с проектом.
set -e
cd "$(dirname "$0")/.."
docker compose exec -T app node api/scripts/backup.mjs
mkdir -p backups
docker compose cp app:/data "backups/data-$(date +%F)"
echo "Готово: backups/data-$(date +%F)"
