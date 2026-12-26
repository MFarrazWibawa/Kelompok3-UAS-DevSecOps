# -----------------------------------------------------------------------------
# Stage 1: Frontend Builder (React + Vite + Tailwind)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS frontend-builder
WORKDIR /build/frontend

COPY frontend/package*.json ./
RUN npm install --no-audit --no-fund

COPY frontend/ ./
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Backend Dependencies Builder (production dependencies only)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS backend-builder
WORKDIR /build/backend

COPY backend/package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# -----------------------------------------------------------------------------
# Stage 3: Minimal Production Runtime Image
# No devDependencies, no build tools, no tests, no frontend source, no secrets
# -----------------------------------------------------------------------------
FROM node:20-alpine AS production

ENV NODE_ENV=production \
    PORT=4000 \
    APP_VERSION=1.0.0

RUN apk add --no-cache dumb-init curl \
    && addgroup -g 1001 -S appgroup \
    && adduser -u 1001 -S appuser -G appgroup

WORKDIR /app

COPY --from=backend-builder --chown=appuser:appgroup /build/backend/node_modules ./node_modules
COPY --chown=appuser:appgroup backend/package.json ./package.json
COPY --chown=appuser:appgroup backend/src ./src
COPY --from=frontend-builder --chown=appuser:appgroup /build/frontend/dist ./public

USER appuser

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:4000/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "src/server.js"]
