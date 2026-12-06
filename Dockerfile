# 1) собираем сайт  2) кладём его рядом с сервером в один контейнер
FROM node:22-slim AS web
WORKDIR /src
COPY apps/web ./apps/web
RUN node apps/web/scripts/build.mjs

FROM node:22-slim
ENV NODE_ENV=production DATA_DIR=/data WEB_DIR=/app/web PORT=3000
WORKDIR /app
COPY apps/api ./api
COPY --from=web /src/apps/web/dist ./web
RUN mkdir -p /data && chown -R node:node /data /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "api/src/server.mjs"]
