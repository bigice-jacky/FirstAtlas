import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // Default locale. Temporary (307) so the default can change later
      // (e.g. Accept-Language detection) without stale permanent caches.
      { source: "/", destination: "/zh-Hant", permanent: false },
    ];
  },
};

export default nextConfig;
