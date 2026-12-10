# syntax=docker/dockerfile:1

FROM node:25-alpine AS builder
WORKDIR /app

RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/storefront/package.json ./apps/storefront/package.json
COPY apps/backend/package.json ./apps/backend/package.json

RUN npm ci --workspace=@interdispo/shared-types --workspace=@interdispo/storefront --include-workspace-root

COPY apps/storefront ./apps/storefront

ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL=""
ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=""
ARG NEXT_PUBLIC_MEILISEARCH_HOST=""
ARG NEXT_PUBLIC_MEILISEARCH_SEARCH_KEY=""
ARG NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=""
ARG NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION="true"
ARG NEXT_PUBLIC_WA_CS_NUMBER=""
ARG NEXT_PUBLIC_CDN_URL=""
ARG NEXT_PUBLIC_SENTRY_DSN=""
ARG NEXT_PUBLIC_SENTRY_ENVIRONMENT="production"

ENV NEXT_PUBLIC_MEDUSA_BACKEND_URL=${NEXT_PUBLIC_MEDUSA_BACKEND_URL} \
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY} \
    NEXT_PUBLIC_MEILISEARCH_HOST=${NEXT_PUBLIC_MEILISEARCH_HOST} \
    NEXT_PUBLIC_MEILISEARCH_SEARCH_KEY=${NEXT_PUBLIC_MEILISEARCH_SEARCH_KEY} \
    NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=${NEXT_PUBLIC_MIDTRANS_CLIENT_KEY} \
    NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION=${NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION} \
    NEXT_PUBLIC_WA_CS_NUMBER=${NEXT_PUBLIC_WA_CS_NUMBER} \
    NEXT_PUBLIC_CDN_URL=${NEXT_PUBLIC_CDN_URL} \
    NEXT_PUBLIC_SENTRY_DSN=${NEXT_PUBLIC_SENTRY_DSN} \
    NEXT_PUBLIC_SENTRY_ENVIRONMENT=${NEXT_PUBLIC_SENTRY_ENVIRONMENT} \
    NEXT_TELEMETRY_DISABLED=1

RUN npm --workspace=@interdispo/storefront run build

FROM node:25-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    NEXT_TELEMETRY_DISABLED=1

# Runtime hanya butuh `node`; npm bawaan image (cross-spawn lama) dibuang agar lolos scan Trivy CRITICAL.
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/static ./apps/storefront/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/public ./apps/storefront/public

USER nextjs
EXPOSE 3000

CMD ["node", "apps/storefront/server.js"]
