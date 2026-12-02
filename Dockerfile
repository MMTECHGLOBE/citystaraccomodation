# =============================================================================
# COOLIFY DOCKERFILE - TRAVEL VIEW HOTEL BACKEND (@citystar/backend)
# Build context: repository root (/)
# =============================================================================

FROM node:22-slim AS base

# Install OpenSSL (required by Prisma) and curl (for healthchecks)
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy root and workspace manifests for deterministic npm ci
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/package.json
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

# Install dependencies for shared + backend workspaces (including devDeps for tsc/prisma)
RUN npm ci --include=dev --workspace=@citystar/shared --workspace=@citystar/backend --include-workspace-root

# Copy source code for shared and backend
COPY shared ./shared
COPY backend ./backend

# Build @citystar/shared, generate Prisma client, and compile @citystar/backend
RUN npm run build:shared \
  && npm run prisma:generate \
  && npm run build:backend

ENV NODE_ENV=production
ENV PORT=10000

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://localhost:${PORT}/health || exit 1

CMD ["npm", "run", "start:backend"]
