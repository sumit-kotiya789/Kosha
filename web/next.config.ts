import { join } from "node:path";
import type { NextConfig } from "next";

const repoRoot = join(process.cwd(), "..");

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: repoRoot },
  outputFileTracingRoot: repoRoot,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
};

export default nextConfig;
