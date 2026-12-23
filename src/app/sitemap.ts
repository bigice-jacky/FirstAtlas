import type { MetadataRoute } from "next";
import { getAllChannels, getLatestVerifiedDate } from "@/lib/channels";
import { SUPPORTED_LOCALES } from "@/lib/i18n";
import { buildAlternates, channelPath } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const channels = getAllChannels();
  const latest = getLatestVerifiedDate(channels);

  const directory: MetadataRoute.Sitemap = SUPPORTED_LOCALES.map((locale) => {
    const alt = buildAlternates("", locale);
    return {
      url: alt.canonical,
      ...(latest ? { lastModified: latest } : {}),
      changeFrequency: "weekly",
      priority: 1,
      alternates: { languages: alt.languages },
    };
  });

  const channelPages: MetadataRoute.Sitemap = channels.flatMap((c) =>
    SUPPORTED_LOCALES.map((locale) => {
      const alt = buildAlternates(channelPath(c.slug), locale);
      return {
        url: alt.canonical,
        lastModified: c.lastVerifiedAt,
        changeFrequency: "monthly" as const,
        priority: 0.8,
        alternates: { languages: alt.languages },
      };
    }),
  );

  return [...directory, ...channelPages];
}
