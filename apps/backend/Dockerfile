# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app

RUN apk add --no-cache libc6-compat python3 make g++

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/backend/package.json ./apps/backend/package.json
COPY apps/storefront/package.json ./apps/storefront/package.json

RUN npm ci --workspace=@interdispo/shared-types --workspace=@interdispo/backend --include-workspace-root

COPY apps/backend ./apps/backend

ENV NODE_PATH=/app/node_modules:/app/apps/backend/node_modules

WORKDIR /app/apps/backend

RUN if [ -d /app/node_modules/@medusajs/dashboard/node_modules/@medusajs/ui ]; then \
      ln -sf /app/node_modules/@medusajs/dashboard/node_modules/@medusajs/ui /app/node_modules/@medusajs/ui && \
      mkdir -p /app/apps/backend/node_modules/@medusajs && \
      ln -sf /app/node_modules/@medusajs/dashboard/node_modules/@medusajs/ui /app/apps/backend/node_modules/@medusajs/ui; \
    fi

# Admin SPA di-bundle saat build: backendUrl dibaca sekarang, bukan saat container start.
# "/" = same-origin, jadi Admin memanggil API di domain tempat ia dibuka.
ARG ADMIN_BACKEND_URL=/
ENV ADMIN_BACKEND_URL=${ADMIN_BACKEND_URL}

RUN npm run build

# medusa-config.js membaca aset brand Admin saat start; migrasi SQL dipakai run-migrations.js.
RUN mkdir -p .medusa/server/src/admin && \
    cp -r src/admin/brand .medusa/server/src/admin/brand && \
    cp src/migrations/*.sql .medusa/server/src/migrations/

FROM node:22-alpine AS runner
WORKDIR /app

RUN apk add --no-cache libc6-compat

ENV NODE_ENV=production \
    PORT=9000 \
    NODE_PATH=/app/node_modules:/app/apps/backend/node_modules

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/backend ./apps/backend

# Medusa v2 dijalankan dari hasil build (.medusa/server); dependensi di-resolve dari /app/node_modules.
WORKDIR /app/apps/backend/.medusa/server
EXPOSE 9000

CMD ["node", "/app/node_modules/@medusajs/cli/cli.js", "start"]
