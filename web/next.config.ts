import { join } from "node:path";
import type { NextConfig } from "next";

const repoRoot = join(process.cwd(), "..");

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: repoRoot },
  outputFileTracingRoot: repoRoot,
};

export default nextConfig;
