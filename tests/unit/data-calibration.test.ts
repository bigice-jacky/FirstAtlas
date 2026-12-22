/**
 * Pre-launch data calibration (refine spec, group 1.3): AI tool directories whose audience
 * skews toward early adopters / makers are "mixed", not pure end customers.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getAllChannels, getChannelBySlug } from "@/lib/channels";
import { CHANNELS_DIR, channelFiles, readRawChannel } from "./fixtures";

const SOURCE = path.join(process.cwd(), "channels.json");

describe("audience calibration", () => {
  it("future-tools is mixed in its data file and through the loader", () => {
    const raw = readRawChannel("future-tools.json") as { slug: string; audienceType: string };
    expect(raw.slug).toBe("future-tools");
    expect(raw.audienceType).toBe("mixed");
    expect(getChannelBySlug("future-tools")?.audienceType).toBe("mixed");
  });

  it("leaves exactly 9 real-customer channels, and the exact set is the expected one", () => {
    const real = getAllChannels()
      .filter((c) => c.audienceType === "real-customers")
      .map((c) => c.slug)
      .sort();
    expect(real).toEqual([
      "alternativeto",
      "ptt-android",
      "ptt-ezsoft",
      "ptt-ios",
      "ptt-mac",
      "reddit-iosapps",
      "reddit-macapps",
      "reddit-smallbusiness",
      "theresanaiforthat",
    ]);
    expect(real).not.toContain("future-tools");
    // Independent oracle: counted straight from the JSON files, not via the loader.
    const fromFiles = channelFiles().filter(
      (f) => (readRawChannel(f) as { audienceType: string }).audienceType === "real-customers",
    );
    expect(fromFiles).toHaveLength(9);
  });

  it("keeps 27 channels with 9 Taiwan / zh-Hant", () => {
    const all = getAllChannels();
    expect(all).toHaveLength(27);
    expect(all.filter((c) => c.localeRegion === "zh-TW")).toHaveLength(9);
  });
});

// channels.json is a local research export (git-excluded); only check sync where it exists.
describe.skipIf(!fs.existsSync(SOURCE))("channels.json ↔ data/channels sync", () => {
  it("channels.json marks future-tools as mixed", () => {
    const src = JSON.parse(fs.readFileSync(SOURCE, "utf8")) as { channels: { id: string; audience_type: string }[] };
    expect(src.channels.find((c) => c.id === "future-tools")?.audience_type).toBe("mixed");
  });

  it("re-importing channels.json into a temp dir reproduces data/channels byte for byte", () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "channels-sync-"));
    try {
      execFileSync(process.execPath, [path.join("node_modules", "tsx", "dist", "cli.mjs"), "scripts/import-channels.ts"], {
        cwd: process.cwd(),
        env: { ...process.env, CHANNELS_DIR: out },
        stdio: "pipe",
      });
      const imported = fs.readdirSync(out).filter((f) => f.endsWith(".json")).sort();
      expect(imported).toEqual(channelFiles());
      for (const f of imported) {
        expect(fs.readFileSync(path.join(out, f), "utf8"), f).toBe(fs.readFileSync(path.join(CHANNELS_DIR, f), "utf8"));
      }
    } finally {
      fs.rmSync(out, { recursive: true, force: true });
    }
  }, 30_000);
});
