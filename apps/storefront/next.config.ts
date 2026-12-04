import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@interdispo/shared-types"],
}

export default nextConfig
