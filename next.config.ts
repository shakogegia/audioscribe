import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*" },
      { protocol: "http", hostname: "*" },
    ],
  },
  // Settings pages moved under /settings when they became a dialog.
  async redirects() {
    return [
      { source: "/setup/:section", destination: "/settings/:section", permanent: false },
      { source: "/ios/:section", destination: "/settings/:section", permanent: false },
      { source: "/prompts/suggestions", destination: "/settings/suggestions", permanent: false },
      { source: "/:section(prompts|cache|stats|about)", destination: "/settings/:section", permanent: false },
    ]
  },
  experimental: {
    proxyClientMaxBodySize: "50mb",
  },
}

export default nextConfig
