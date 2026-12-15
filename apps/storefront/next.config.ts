import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  // Jangan bocorkan framework lewat header X-Powered-By.
  poweredByHeader: false,
  transpilePackages: ["@interdispo/shared-types"],
  // Lint is enforced by the dedicated CI step (npm run lint), not during image builds.
  eslint: { ignoreDuringBuilds: true },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: "https", hostname: "api.interdispo.co.id", pathname: "/media/**" },
      { protocol: "https", hostname: "www.interdispo.co.id", pathname: "/**" },
      { protocol: "https", hostname: "interdispo.co.id", pathname: "/**" },
      { protocol: "https", hostname: "**.interdispo.co.id", pathname: "/**" },
      { protocol: "https", hostname: "**.interdispo.id", pathname: "/**" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
    ],
  },
}

export default nextConfig
