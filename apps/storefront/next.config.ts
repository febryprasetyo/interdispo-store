import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@interdispo/shared-types"],
  // Lint is enforced by the dedicated CI step (npm run lint), not during image builds.
  eslint: { ignoreDuringBuilds: true },
}

export default nextConfig
