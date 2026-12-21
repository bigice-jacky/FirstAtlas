import { NextResponse } from "next/server";
import { NewsletterSubscribeInputSchema, getNewsletterProvider } from "@/lib/newsletter";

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

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType && !contentType.toLowerCase().includes("application/json")) {
    return errorResponse(415, "unsupported_media_type", "Content-Type must be application/json");
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return errorResponse(400, "invalid_json", "Could not read request body");
  }
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    return errorResponse(413, "payload_too_large", "Request body too large");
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
    return NextResponse.json(
      { ok: true, ...result },
      { status: result.status === "subscribed" ? 201 : 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[newsletter] subscribe failed", err);
    return errorResponse(500, "internal_error", "Could not subscribe right now");
  }
}
