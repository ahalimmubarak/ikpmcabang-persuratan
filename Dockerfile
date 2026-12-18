# Stage 1: Build aplikasi
FROM node:22-slim AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build
RUN npx esbuild src/lib/server/db/init.ts --bundle --platform=node --format=esm --packages=external --outfile=build/init.mjs

# Stage 2: Runtime image ringan & non-root
FROM node:22-slim AS runner

WORKDIR /app

# Pasang mariadb-client untuk fitur backup/restore (mysqldump & mysql)
RUN apt-get update && \
    apt-get install -y --no-install-recommends mariadb-client ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Buat user non-root
RUN groupadd -r appgroup && useradd -r -g appgroup -m -d /home/appuser appuser

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/build ./build
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/fonts ./fonts
COPY docker/entrypoint.sh ./docker/entrypoint.sh

RUN sed -i 's/\r$//' /app/docker/entrypoint.sh && \
    chmod +x /app/docker/entrypoint.sh && \
    mkdir -p /app/data/uploads && \
    chown -R appuser:appgroup /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV TZ=Asia/Jakarta
ENV UPLOAD_DIR=/app/data/uploads

USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/app/docker/entrypoint.sh"]
