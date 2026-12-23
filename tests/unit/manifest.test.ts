import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

describe("web app manifest", () => {
  const m = manifest();

  it("uses the FirstAtlas name and brand colors", () => {
    expect(m).toMatchObject({
      name: "FirstAtlas",
      short_name: "FirstAtlas",
      start_url: "/",
      display: "standalone",
      background_color: "#fafaf9",
      theme_color: "#ea580c",
    });
  });

  it("lists the 192px and 512px PNG app icons", () => {
    expect(m.icons).toEqual([
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ]);
  });
});
