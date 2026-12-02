import { describe, expect, it, vi } from "vitest";
import { check, handleFeedback, toIssue, rateLimited } from "../api/_lib/feedback";

const old = Date.now() - 10_000;
const ok = (raw: object) => {
  const c = check(raw);
  if (!c.ok) throw new Error(c.error);
  return c.value;
};

describe("feedback form checks", () => {
  it("treats a filled honeypot or an instant submit as a bot", () => {
    expect(check({ kind: "idea", message: "hello there", website: "spam.com" })).toMatchObject({ ok: false, silent: true });
    expect(check({ kind: "idea", message: "hello there", startedAt: Date.now() })).toMatchObject({ ok: false, silent: true });
  });
  it("needs a dish name for dish requests and a message for feedback", () => {
    expect(check({ kind: "dish", title: "", startedAt: old })).toMatchObject({ ok: false, error: "title" });
    expect(check({ kind: "bug", message: "hi", startedAt: old })).toMatchObject({ ok: false, error: "message" });
    expect(check({ kind: "nope", message: "hello there", startedAt: old })).toMatchObject({ ok: false, error: "kind" });
  });
  it("never lets the form @-mention someone, and trims long text", () => {
    const v = ok({ kind: "idea", message: "ping @MuizKmz " + "x".repeat(3000), startedAt: old });
    expect(v.message).not.toContain("@M");
    expect(v.message.length).toBe(2000);
  });
});

describe("issue format", () => {
  it("files dish requests with the dish name, origin and labels", () => {
    const issue = toIssue(ok({ kind: "dish", title: "Nasi Kerabu", origin: "Kelantan", message: "Blue rice", name: "Ali", startedAt: old, lang: "ms", page: "/tentang" }));
    expect(issue.title).toBe("Dish request: Nasi Kerabu");
    expect(issue.body).toContain("**From:** Kelantan");
    expect(issue.body).toContain("> Blue rice");
    expect(issue.body).toContain("by Ali");
    expect(issue.labels).toEqual(["from-app", "dish-request"]);
  });
});

describe("handleFeedback", () => {
  const input = { kind: "idea", message: "Add a dark mode please", startedAt: old };

  it("creates the issue and returns its link", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ html_url: "https://github.com/x/y/issues/1" }), { status: 201 }));
    const res = await handleFeedback(input, "ip-a", { token: "t", repo: "x/y" }, fetcher as unknown as typeof fetch);
    expect(res).toEqual({ status: 201, body: { ok: true, url: "https://github.com/x/y/issues/1" } });
    expect(fetcher).toHaveBeenCalledWith("https://api.github.com/repos/x/y/issues", expect.objectContaining({ method: "POST" }));
  });

  it("retries without labels when the token can't set them", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 422 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ html_url: "u" }), { status: 201 }));
    const res = await handleFeedback(input, "ip-b", { token: "t", repo: "x/y" }, fetcher as unknown as typeof fetch);
    expect(res.status).toBe(201);
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).not.toHaveProperty("labels");
  });

  it("refuses without a token in production, and dry-runs in development", async () => {
    expect((await handleFeedback(input, "ip-c", { repo: "x/y" })).status).toBe(503);
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    expect((await handleFeedback(input, "ip-d", { repo: "x/y", allowDryRun: true })).body).toEqual({ ok: true, dryRun: true });
    info.mockRestore();
  });

  it("rate-limits one visitor after 5 messages in 10 minutes", () => {
    for (let i = 0; i < 5; i++) expect(rateLimited("ip-e")).toBe(false);
    expect(rateLimited("ip-e")).toBe(true);
  });
});

describe("viral shop submissions", () => {
  const shop = { kind: "shop", title: "Nasi Lemak Wanjo", origin: "Kampung Baru, KL", link: "https://www.tiktok.com/@someone/video/1", startedAt: old };
  it("needs the area and a link to a social media post", () => {
    expect(check({ ...shop, origin: "" })).toMatchObject({ ok: false, error: "origin" });
    expect(check({ ...shop, link: "https://example.com/post" })).toMatchObject({ ok: false, error: "link" });
    expect(check({ ...shop, link: "http://www.tiktok.com/x" })).toMatchObject({ ok: false, error: "link" });
  });
  it("files a viral-shop issue with the post link", () => {
    const issue = toIssue(ok(shop));
    expect(issue.title).toBe("Viral shop: Nasi Lemak Wanjo (Kampung Baru, KL)");
    expect(issue.body).toContain("**Post:** https://www.tiktok.com/@someone/video/1");
    expect(issue.labels).toEqual(["from-app", "viral-shop"]);
  });
});
