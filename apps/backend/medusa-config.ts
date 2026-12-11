import { readFileSync } from "node:fs"
import { join } from "node:path"
import { loadEnv, defineConfig } from "@medusajs/framework/utils"
import { findEnvironmentConfigErrors, findProductionSecretErrors } from "./src/lib/environment"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

// Pengaman Production/Sandbox: tolak start bila key integrator tidak cocok dengan APP_ENVIRONMENT
// atau bila secret signing kosong/lemah di mode production.
const environmentConfigErrors = [
  ...findEnvironmentConfigErrors(),
  ...findProductionSecretErrors(),
]
if (environmentConfigErrors.length > 0) {
  throw new Error(`[environment] Konfigurasi tidak valid:\n- ${environmentConfigErrors.join("\n- ")}`)
}

const ENVIRONMENT_SWITCH_SCRIPT = readFileSync(join(__dirname, "src/admin/brand/environment-switch.js"), "utf8")

// Admin favicon: replaces the empty placeholder <link rel="icon" href="data:,"> in Medusa's admin index.html.
const ADMIN_FAVICON_HREF = `data:image/svg+xml;base64,${readFileSync(
  join(__dirname, "src/admin/brand/favicon.svg")
).toString("base64")}`

// Admin branding: wordmark (sidebar header) + favicon icon, exposed to admin extensions via window.__INTERDISPO_BRAND__.
const ADMIN_BRAND_SCRIPT = `window.__INTERDISPO_BRAND__=${JSON.stringify({
  logo: `data:image/png;base64,${readFileSync(join(__dirname, "src/admin/brand/logo-interdispo.png")).toString("base64")}`,
  icon: ADMIN_FAVICON_HREF,
})};`

const ADMIN_LOCALE_LOCK_SCRIPT = readFileSync(join(__dirname, "src/admin/brand/locale-lock.js"), "utf8")

const hasGarageS3 = Boolean(
  process.env.GARAGE_S3_ENDPOINT &&
    process.env.GARAGE_S3_ACCESS_KEY &&
    process.env.GARAGE_S3_SECRET_KEY &&
    process.env.GARAGE_S3_BUCKET
)

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    workerMode: (process.env.MEDUSA_WORKER_MODE as "shared" | "worker" | "server") || "shared",
    http: {
      storeCors: process.env.STORE_CORS || "http://localhost:3000",
      adminCors: process.env.ADMIN_CORS || "http://localhost:9000",
      authCors: process.env.AUTH_CORS || "http://localhost:3000,http://localhost:9000",
      jwtSecret: process.env.JWT_SECRET || "supersecret-jwt-key-dev-only",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret-cookie-key-dev-only",
    },
  },
  admin: {
    disable: process.env.MEDUSA_WORKER_MODE === "worker",
    // Production memakai "/" (same-origin) agar Admin jalan di domain mana pun yang melayaninya.
    backendUrl: process.env.ADMIN_BACKEND_URL || process.env.APP_PUBLIC_URL || "http://localhost:9000",
    vite: () => ({
      server: {
        allowedHosts: [
          "localhost",
          "127.0.0.1",
          "interdispo-api.cahayamascemerlang.co.id",
          "interdispo-staging.cahayamascemerlang.co.id",
          "interdispo.co.id",
          "www.interdispo.co.id",
          "staging.interdispo.co.id",
          "api.interdispo.co.id",
          "sandbox.interdispo.co.id",
          "sandbox-api.interdispo.co.id",
        ],
      },
      plugins: [
        {
          name: "fix-docker-app-base-collision",
          resolveId(source: string) {
            if (source.startsWith("/apps/backend/")) {
              return `/app${source}`
            }
            return null
          },
        },
        {
          // Locks the admin to Bahasa Indonesia + id-ID formatting for everyone (see locale-lock.js).
          name: "interdispo-admin-locale-lock",
          transformIndexHtml(html: string) {
            return html.replace("</head>", `<script>${ADMIN_LOCALE_LOCK_SCRIPT}</script></head>`)
          },
        },
        {
          // Dropdown Environment (Production / Sandbox) + penanda SANDBOX di semua halaman Admin.
          name: "interdispo-admin-environment-switch",
          transformIndexHtml(html: string) {
            return html.replace("</body>", `<script>${ENVIRONMENT_SWITCH_SCRIPT}</script></body>`)
          },
        },
        {
          // Interdispo branding: page title + logo assets for lib/admin-chrome.ts (sidebar header, store menu).
          name: "interdispo-admin-brand",
          transformIndexHtml(html: string) {
            return html
              .replace(/<title>[^<]*<\/title>/, "<title>Interdispo Admin</title>")
              .replace("</head>", `<script>${ADMIN_BRAND_SCRIPT}</script></head>`)
          },
        },
        {
          name: "interdispo-admin-favicon",
          transformIndexHtml(html: string) {
            return html.replace(
              /<link rel="icon" href="data:," data-placeholder-favicon\s*\/?>/,
              `<link rel="icon" type="image/svg+xml" href="${ADMIN_FAVICON_HREF}" />`
            )
          },
        },
      ],
    }),
  },
  modules: [
    {
      resolve: "@medusajs/medusa/cache-redis",
      options: {
        redisUrl: process.env.REDIS_CACHE_URL || process.env.REDIS_URL,
      },
    },
    {
      resolve: "@medusajs/medusa/event-bus-redis",
      options: {
        redisUrl: process.env.REDIS_URL,
      },
    },
    {
      resolve: "@medusajs/medusa/workflow-engine-redis",
      options: {
        redis: {
          url: process.env.REDIS_URL,
        },
      },
    },
    ...(hasGarageS3
      ? [
          {
            resolve: "@medusajs/medusa/file",
            options: {
              providers: [
                {
                  resolve: "@medusajs/medusa/file-s3",
                  id: "s3",
                  options: {
                    file_url: (
                      process.env.GARAGE_S3_PUBLIC_URL ||
                      `${process.env.GARAGE_S3_ENDPOINT}/${process.env.GARAGE_S3_BUCKET}`
                    ).replace(/\/+$/, ""),
                    access_key_id: process.env.GARAGE_S3_ACCESS_KEY,
                    secret_access_key: process.env.GARAGE_S3_SECRET_KEY,
                    region: process.env.GARAGE_S3_REGION || "garage",
                    bucket: process.env.GARAGE_S3_BUCKET,
                    endpoint: process.env.GARAGE_S3_ENDPOINT,
                    acl: false,
                    additional_client_config: {
                      forcePathStyle: true,
                    },
                  },
                },
              ],
            },
          },
        ]
      : []),
  ],
})
