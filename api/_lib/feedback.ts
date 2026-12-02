/**
 * Turns a message from the in-app form into a GitHub issue.
 * Runs only on the server (Vercel function, or the Vite dev server); the GitHub token never reaches the browser.
 */

declare const process: { env: Record<string, string | undefined> };

export type FeedbackKind = "dish" | "shop" | "idea" | "bug" | "other";

export interface FeedbackInput {
  kind: FeedbackKind;
  /** Dish name (dish) or short summary (others). */
  title: string;
  message: string;
  /** Where the dish is from (dish), or the shop's area and state (shop). */
  origin?: string;
  /** Link to the original social media post (viral shops). */
  link?: string;
  /** Optional nickname shown in the issue. */
  name?: string;
  /** Honeypot: real people never fill this hidden field. */
  website?: string;
  /** When the form was opened (ms since epoch); bots submit instantly. */
  startedAt?: number;
  lang?: string;
  page?: string;
}

export interface Env {
  token?: string;
  repo: string;
  /** Without a token: pretend it worked and log the issue (local development only). */
  allowDryRun?: boolean;
}

export interface Result {
  status: number;
  body: { ok: boolean; url?: string; dryRun?: boolean; error?: string };
}

const KINDS: FeedbackKind[] = ["dish", "shop", "idea", "bug", "other"];
/** Same hosts the data validator accepts for a viral shop's source. */
const SOURCE_HOSTS = ["tiktok.com", "instagram.com", "youtube.com", "youtu.be", "facebook.com", "fb.watch", "threads.net", "x.com", "twitter.com"];

export function isSocialLink(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www|m|vm)\./, "");
    return u.protocol === "https:" && SOURCE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
const LIMITS = { title: 80, message: 2000, origin: 80, name: 40 };
const MIN_FILL_MS = 2500;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

export function envFromProcess(): Env {
  return { token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPO || "MuizKmz/makan-mana-picker" };
}

/** Best-effort rate limit per visitor (resets when the server instance restarts). */
export function rateLimited(ip: string, now = Date.now()): boolean {
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(ip, hits);
    return true;
  }
  hits.push(now);
  recent.set(ip, hits);
  return false;
}

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/@/g, "@​") // never @-mention anyone from a public form
    .trim()
    .slice(0, max);
}

const quote = (text: string) => text.split("\n").map((line) => `> ${line}`).join("\n");

export type Checked = { ok: true; value: Required<Pick<FeedbackInput, "kind" | "title" | "message">> & Pick<FeedbackInput, "origin" | "link" | "name" | "lang" | "page"> } | { ok: false; error: string; silent?: boolean };

/** Validates and tidies the form. "silent" means a bot: answer OK but create nothing. */
export function check(raw: unknown, now = Date.now()): Checked {
  const input = (raw ?? {}) as Partial<FeedbackInput>;
  if (input.website) return { ok: false, error: "bot", silent: true };
  if (typeof input.startedAt === "number" && now - input.startedAt < MIN_FILL_MS) return { ok: false, error: "bot", silent: true };
  const kind = KINDS.includes(input.kind as FeedbackKind) ? (input.kind as FeedbackKind) : null;
  if (!kind) return { ok: false, error: "kind" };
  const title = clean(input.title, LIMITS.title);
  const message = clean(input.message, LIMITS.message);
  const origin = clean(input.origin, LIMITS.origin);
  const link = typeof input.link === "string" ? input.link.trim().slice(0, 300) : "";
  if ((kind === "dish" || kind === "shop") && title.length < 2) return { ok: false, error: "title" };
  if (kind === "shop" && origin.length < 2) return { ok: false, error: "origin" };
  if (kind === "shop" && !isSocialLink(link)) return { ok: false, error: "link" };
  if (kind !== "dish" && kind !== "shop" && message.length < 5) return { ok: false, error: "message" };
  return {
    ok: true,
    value: {
      kind,
      title: title || message.split("\n")[0].slice(0, 60),
      message,
      origin: origin || undefined,
      link: kind === "shop" ? link : undefined,
      name: clean(input.name, LIMITS.name) || undefined,
      lang: input.lang === "en" ? "en" : "ms",
      page: clean(input.page, 80) || undefined,
    },
  };
}

const PREFIX: Record<FeedbackKind, string> = { dish: "Dish request", shop: "Viral shop", idea: "Idea", bug: "Problem", other: "Feedback" };
const LABEL: Record<FeedbackKind, string> = { dish: "dish-request", shop: "viral-shop", idea: "idea", bug: "bug", other: "feedback" };

export function toIssue(v: Extract<Checked, { ok: true }>["value"]) {
  const lines: string[] = [];
  if (v.kind === "dish") {
    lines.push(`**Dish:** ${v.title}`);
    if (v.origin) lines.push(`**From:** ${v.origin}`);
    if (v.message) lines.push("", "**What it is:**", quote(v.message));
  } else if (v.kind === "shop") {
    lines.push(`**Shop:** ${v.title}`, `**Area:** ${v.origin}`, `**Post:** ${v.link}`);
    if (v.message) lines.push("", "**What to order / why it's viral:**", quote(v.message));
    lines.push("", "Before adding to `src/data/viral-shops.json`: open the post, check the shop is real and still open, then run `npm run validate`.");
  } else {
    lines.push(quote(v.message));
  }
  lines.push(
    "",
    "---",
    `Sent from the Makan Mana app${v.name ? ` by ${v.name}` : ""} · language: ${v.lang}${v.page ? ` · page: ${v.page}` : ""}.`,
    "Not checked by a person yet."
  );
  return {
    title: `${PREFIX[v.kind]}: ${v.title}${v.kind === "shop" && v.origin ? ` (${v.origin})` : ""}`.slice(0, 120),
    body: lines.join("\n"),
    labels: ["from-app", LABEL[v.kind]],
  };
}

export async function handleFeedback(raw: unknown, ip: string, env: Env, fetcher: typeof fetch = fetch): Promise<Result> {
  const checked = check(raw);
  if (!checked.ok) {
    return checked.silent ? { status: 200, body: { ok: true } } : { status: 400, body: { ok: false, error: checked.error } };
  }
  if (rateLimited(ip)) return { status: 429, body: { ok: false, error: "rate" } };

  const issue = toIssue(checked.value);
  if (!env.token) {
    if (env.allowDryRun) {
      console.info("[feedback] dry run (no GITHUB_TOKEN), would create:\n", issue);
      return { status: 200, body: { ok: true, dryRun: true } };
    }
    return { status: 503, body: { ok: false, error: "not-configured" } };
  }

  const post = (payload: object) =>
    fetcher(`https://api.github.com/repos/${env.repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "makan-mana-feedback",
      },
      body: JSON.stringify(payload),
    });

  try {
    let res = await post(issue);
    // A token without permission to set labels gets refused; try once more without them.
    if (res.status === 403 || res.status === 422) res = await post({ title: issue.title, body: issue.body });
    if (!res.ok) return { status: 502, body: { ok: false, error: "github" } };
    const json = (await res.json()) as { html_url?: string };
    return { status: 201, body: { ok: true, url: json.html_url } };
  } catch {
    return { status: 502, body: { ok: false, error: "github" } };
  }
}
