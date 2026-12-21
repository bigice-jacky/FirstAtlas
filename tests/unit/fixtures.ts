import fs from "node:fs";
import path from "node:path";
import { ChannelSchema, type Channel, type ChannelInput } from "@/lib/schema";

export const CHANNELS_DIR = path.join(process.cwd(), "data", "channels");

export function channelFiles(): string[] {
  return fs
    .readdirSync(CHANNELS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
}

export function readRawChannel(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(CHANNELS_DIR, file), "utf8"));
}

/** A minimal valid channel input; override any field per test. */
export function makeChannelInput(overrides: Partial<ChannelInput> = {}): ChannelInput {
  return {
    slug: "test-channel",
    name: { zhHant: "測試通路", en: "Test Channel" },
    url: "https://example.com/",
    platform: "forum",
    audienceType: "real-customers",
    productTypes: ["saas"],
    localeRegion: "zh-TW",
    pricing: "free",
    promoFriendliness: "medium",
    summary: { zhHant: "測試摘要", en: "Test summary" },
    targetAudience: { zhHant: "測試受眾", en: "Test audience" },
    promoRules: { zhHant: ["規則一"], en: ["Rule one"] },
    antiRemovalTips: { guidance: { zhHant: ["建議"], en: ["Advice"] } },
    caseStudies: [{ summary: { zhHant: "案例", en: "Case" } }],
    tags: ["test"],
    lastVerifiedAt: "2026-12-01",
    sampleData: false,
    ...overrides,
  };
}

export function makeChannel(overrides: Partial<ChannelInput> = {}): Channel {
  return ChannelSchema.parse(makeChannelInput(overrides));
}
