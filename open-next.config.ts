import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve prerendered pages from Workers static assets (free). No KV/R2 (avoids any paid product).
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
