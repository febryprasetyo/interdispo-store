import { loadEnv, defineConfig } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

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
    backendUrl: process.env.APP_PUBLIC_URL || "http://localhost:9000",
    vite: () => ({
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
