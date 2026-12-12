import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  typedRoutes: true,
  async rewrites() {
    const backend = (process.env.NEXT_PUBLIC_BACKEND_BASE_URL ?? "http://127.0.0.1:8081").trim().replace(/\/$/, "")
    return backend ? [{ source: "/api/:path*", destination: `${backend}/api/:path*` }] : []
  },
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    root: process.cwd(),
  },
}

export default nextConfig
