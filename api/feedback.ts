import { envFromProcess, handleFeedback } from "./_lib/feedback.js";

/** POST /api/feedback: the in-app "Add a dish" and "Send feedback" forms. Creates a GitHub issue. */
export async function POST(request: Request): Promise<Response> {
  let body: unknown = null;
  try {
    const text = await request.text();
    if (text.length > 10_000) return Response.json({ ok: false, error: "too-large" }, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, error: "json" }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const result = await handleFeedback(body, ip, envFromProcess());
  return Response.json(result.body, { status: result.status });
}
