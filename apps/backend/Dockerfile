# syntax=docker/dockerfile:1

FROM node:25-alpine AS builder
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

# medusa-config.js membaca aset brand Admin saat start; migrasi SQL dipakai run-migrations.js;
# src/data berisi direktori wilayah (wilayah-kodepos.tsv.gz) yang diimpor saat migrasi.
RUN mkdir -p .medusa/server/src/admin .medusa/server/src/data && \
    cp -r src/admin/brand .medusa/server/src/admin/brand && \
    cp src/migrations/*.sql .medusa/server/src/migrations/ && \
    cp src/data/wilayah-kodepos.tsv.gz .medusa/server/src/data/

FROM node:25-alpine AS runner
WORKDIR /app

RUN apk add --no-cache libc6-compat

ENV NODE_ENV=production \
    PORT=9000 \
    NODE_PATH=/app/node_modules:/app/apps/backend/node_modules

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/backend ./apps/backend

# Runtime hanya butuh `node`. npm bawaan image (cross-spawn lama) dan binary esbuild (Go stdlib lama,
# dipakai vite saat build Admin) tidak dipakai `medusa start`, jadi dibuang agar lolos scan Trivy CRITICAL.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    && find /app/node_modules /app/apps/backend/node_modules -type d -path "*/@esbuild/*" -prune -exec rm -rf {} + 2>/dev/null || true

# Medusa v2 dijalankan dari hasil build (.medusa/server); dependensi di-resolve dari /app/node_modules.
WORKDIR /app/apps/backend/.medusa/server
EXPOSE 9000

CMD ["node", "/app/node_modules/@medusajs/cli/cli.js", "start"]
