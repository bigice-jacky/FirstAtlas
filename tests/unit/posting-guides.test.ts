import { describe, expect, it } from "vitest";
import { getAllChannels } from "@/lib/channels";
import { getPostingGuide, listPostingGuideSlugs } from "@/lib/posting-guides";

const CJK = /[　-〿㐀-鿿＀-￯]/;
const channels = getAllChannels();

describe("posting guides", () => {
  it("covers every channel slug and no extras", () => {
    expect(listPostingGuideSlugs()).toEqual(channels.map((c) => c.slug).sort());
  });

  it.each(channels.map((c) => c.slug))("%s has bilingual checklist and example template", (slug) => {
    const guide = getPostingGuide(slug);
    expect(guide).not.toBeNull();
    expect(guide!.checklist.zhHant.length).toBeGreaterThan(0);
    expect(guide!.checklist.zhHant).toHaveLength(guide!.checklist.en.length);
    expect(guide!.template.title.zhHant.trim()).toBeTruthy();
    expect(guide!.template.title.en.trim()).toBeTruthy();
    expect(guide!.template.body.zhHant.trim()).toBeTruthy();
    expect(guide!.template.body.en.trim()).toBeTruthy();
    for (const text of [...guide!.checklist.en, guide!.template.title.en, guide!.template.body.en]) {
      expect(text, slug).not.toMatch(CJK);
    }
  });

  it("keeps PTT iOS checklist on the verified iAPP / promo / Monday / sticky-thread split", () => {
    const guide = getPostingGuide("ptt-ios")!;
    expect(guide.checklist.zhHant.join("\n")).toMatch(/\[iAPP\]/);
    expect(guide.checklist.zhHant.join("\n")).toMatch(/\[廣宣\]/);
    expect(guide.checklist.zhHant.join("\n")).toMatch(/週一/);
    expect(guide.checklist.zhHant.join("\n")).toMatch(/置底專區/);
    expect(guide.template.title.zhHant).toMatch(/^\[iAPP\]/);
    expect(guide.template.title.en).toMatch(/^\[iAPP\]/);
  });

  it("keeps Threads guidance actionable without inventing case-study metrics", () => {
    const threads = channels.find((c) => c.slug === "threads-zh-indie-dev")!;
    expect(threads.caseStudies[0]!.summary.zhHant).toBe("未找到可驗證的案例。");
    expect(threads.antiRemovalTips.guidance!.zhHant.join("\n")).toMatch(/搜尋/);
    expect(threads.antiRemovalTips.guidance!.en.join("\n")).toMatch(/Search before you post/);
  });
});
