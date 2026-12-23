import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // `/` → locale redirect lives in `src/middleware.ts` (cookie → Accept-Language → country → en).
};

export default nextConfig;
