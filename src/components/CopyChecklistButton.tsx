"use client";
import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const previous = document.activeElement;
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.append(area);
    try {
      area.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      area.remove();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    }
  }
}

export default function CopyChecklistButton({
  text,
  labels,
}: {
  text: string;
  labels: Dictionary["channel"]["copyChecklist"];
}) {
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  async function handleCopy() {
    const ok = await copy(text);
    window.clearTimeout(timer.current);
    setFeedback(ok ? labels.copied : labels.failed);
    timer.current = window.setTimeout(() => setFeedback(""), 3000);
  }
  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        className="primary w-full border border-stone-200 bg-stone-50 text-zinc-900 hover:border-orange-300"
      >
        <Copy size={16} />
        {labels.button}
      </button>
      <p role="status" className="text-center text-sm font-medium not-empty:mt-2">
        {feedback}
      </p>
    </>
  );
}
