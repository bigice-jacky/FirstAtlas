import { NextResponse } from "next/server";
import { NewsletterSubscribeInputSchema, getNewsletterProvider, sendWelcomeEmail } from "@/lib/newsletter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4 * 1024;

type ErrorCode = "invalid_json" | "invalid_input" | "payload_too_large" | "unsupported_media_type" | "internal_error";

function errorResponse(status: number, code: ErrorCode, message: string, fields?: Record<string, string[]>) {
  return NextResponse.json(
    { ok: false, error: { code, message, ...(fields ? { fields } : {}) } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

/** Returns the lowercased media type (parameters after `;` stripped), or null if absent. */
function mediaType(header: string | null): string | null {
  if (header === null) return null;
  const type = header.split(";", 1)[0]!.trim().toLowerCase();
  return type === "" ? null : type;
}

class PayloadTooLargeError extends Error {}

/**
 * Reads the body as UTF-8 while enforcing a cumulative byte limit, so an
 * oversized (or lying / chunked) request is rejected without buffering it.
 */
async function readBodyWithLimit(request: Request, limit: number): Promise<string> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      throw new PayloadTooLargeError();
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export async function POST(request: Request) {
  if (mediaType(request.headers.get("content-type")) !== "application/json") {
    return errorResponse(415, "unsupported_media_type", "Content-Type must be application/json");
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const declared = Number(contentLength);
    if (!/^\d+$/.test(contentLength.trim()) || !Number.isSafeInteger(declared)) {
      return errorResponse(400, "invalid_json", "Invalid Content-Length header");
    }
    if (declared > MAX_BODY_BYTES) {
      return errorResponse(413, "payload_too_large", "Request body too large");
    }
  }

  let text: string;
  try {
    text = await readBodyWithLimit(request, MAX_BODY_BYTES);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return errorResponse(413, "payload_too_large", "Request body too large");
    }
    return errorResponse(400, "invalid_json", "Could not read request body");
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return errorResponse(400, "invalid_json", "Request body must be valid JSON");
  }

  const parsed = NewsletterSubscribeInputSchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_root";
      (fields[key] ??= []).push(issue.message);
    }
    const message = fields.email ? "Invalid email address" : "Invalid request";
    return errorResponse(400, "invalid_input", message, fields);
  }

  try {
    const result = await getNewsletterProvider().subscribe(parsed.data);
    let welcomeEmail: { sent: boolean; messageId?: string; error?: string } | undefined;
    if (result.status === "subscribed") {
      try {
        welcomeEmail = await sendWelcomeEmail({ email: result.email, locale: parsed.data.locale });
      } catch (emailErr) {
        console.error("[newsletter] unexpected welcome email error", emailErr);
        welcomeEmail = { sent: false, error: "unexpected_error" };
      }
    }
    return NextResponse.json(
      { ok: true, ...result, ...(welcomeEmail ? { welcomeEmail } : {}) },
      { status: result.status === "subscribed" ? 201 : 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[newsletter] subscribe failed", err);
    return errorResponse(500, "internal_error", "Could not subscribe right now");
  }
}
