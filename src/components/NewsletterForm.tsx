"use client";

import { useId, useState, type FormEvent } from "react";
import { z } from "zod";
import { getDictionary, type Locale } from "@/lib/i18n";

export default function NewsletterForm({
  locale,
  source,
  variant = "light",
}: {
  locale: Locale;
  source: string;
  variant?: "light" | "dark" | "compact" | "planb";
}) {
  const inputId = useId();
  const feedbackId = useId();
  const t = getDictionary(locale).newsletter;
  const [state, setState] = useState<
    keyof typeof t.status | "idle" | "loading"
  >("idle");
  const error =
    state === "invalidEmail" || state === "error" || state === "network";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    if (!z.email().max(254).safeParse(email).success)
      return setState("invalidEmail");
    setState("loading");
    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale, source }),
      });
      switch (response.status) {
        case 201:
          return setState("subscribed");
        case 200:
          return setState("alreadySubscribed");
        case 400:
          return setState("invalidEmail");
        default:
          setState("error");
      }
    } catch {
      setState("network");
    }
  }
  return (
    <form
      className={variant === "dark" ? "dark-form" : undefined}
      noValidate
      onSubmit={submit}
    >
      <label htmlFor={inputId} className="sr-only">
        {t.emailLabel}
      </label>
      <div
        className={
          variant === "planb"
            ? "form"
            : variant === "compact"
              ? "grid gap-2"
              : "grid gap-2 sm:flex"
        }
      >
        <input
          id={inputId}
          type="email"
          autoComplete="email"
          name="email"
          required
          placeholder={t.emailPlaceholder}
          aria-invalid={error}
          aria-describedby={feedbackId}
          readOnly={state === "loading"}
          onChange={() => setState("idle")}
          className={
            variant === "planb"
              ? "inp"
              : "min-w-0 flex-1 w-full border border-stone-300 px-3 py-2"
          }
        />
        <button
          className={variant === "planb" ? "go" : "btn orange"}
          disabled={state === "loading"}
        >
          {state === "loading" ? t.submitting : t.submit}
        </button>
      </div>
      <div id={feedbackId} className="text-sm [&>p:not(:empty)]:mt-2">
        <p role="status" aria-live="polite" className="text-emerald-800">
          {error || state === "idle"
            ? ""
            : state === "loading"
              ? t.submitting
              : t.status[state]}
        </p>
        {error && (
          <p role="alert" className="text-rose-800">
            {t.status[state]}
          </p>
        )}
      </div>
    </form>
  );
}
