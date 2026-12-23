import { getAllChannels } from "@/lib/channels";
import { generateLlmsTxt } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  return new Response(generateLlmsTxt(getAllChannels()), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
