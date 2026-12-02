import type { FeedbackInput } from "../../api/_lib/feedback";

export type SendResult = { ok: true; url?: string } | { ok: false; error: string };

/** Sends the form to our own server endpoint, which files it on GitHub. No token or key lives in the browser. */
export async function sendFeedback(input: FeedbackInput): Promise<SendResult> {
  try {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.ok) return { ok: true, url: json.url };
    return { ok: false, error: json.error ?? `http-${res.status}` };
  } catch {
    return { ok: false, error: "offline" };
  }
}

const REPO = "https://github.com/MuizKmz/makan-mana-picker";

/** Fallback: the same message as a pre-filled GitHub issue, for when our endpoint is down. */
export function githubFallbackUrl(title: string, body: string) {
  return `${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}
