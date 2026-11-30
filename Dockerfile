# syntax=docker/dockerfile:1
# my-corner — Next.js standalone image.
# Debian slim (glibc) so the prebuilt bcrypt and sharp binaries load without a compiler.

# ---------- deps ----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Native packages ship prebuilt binaries; install scripts are not needed.
RUN npm ci --ignore-scripts --no-audit --no-fund

# ---------- build ----------
FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Lint enforces the architecture rules; pages render per request, so the build needs no database or secrets.
RUN npm run lint && npm run build

# ---------- runtime ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/data/uploads

RUN groupadd --gid 1001 nodejs \
 && useradd --uid 1001 --gid nodejs --no-create-home nextjs \
 && mkdir -p /app/data/uploads \
 && chown -R nextjs:nodejs /app/data

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# Operational scripts: `docker exec my-corner node scripts/db-migrate.mjs`
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/database ./database

USER nextjs
EXPOSE 3000
VOLUME ["/app/data/uploads"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
