import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, ExternalLink, TriangleAlert, X } from "lucide-react";
import { useFeedback } from "../store/useFeedback";
import { useLang, useT } from "../i18n";
import { githubFallbackUrl, sendFeedback } from "../services/feedbackService";
import type { FeedbackKind } from "../../api/_lib/feedback";

type Status = { state: "idle" | "sending" } | { state: "done"; url?: string; test?: boolean } | { state: "error"; rate?: boolean };

const FIELD =
  "mt-1.5 w-full rounded-control border border-input-line bg-card px-3 text-[15px] shadow-card placeholder:text-placeholder hover:border-input-strong focus:border-focus focus:outline-none";

/**
 * "Suggest a dish" and "Send feedback" forms, in a dialog.
 * People never need a GitHub account: the message goes to /api/feedback, which files it as a GitHub issue.
 */
export function FeedbackDialog() {
  const mode = useFeedback((s) => s.mode);
  const close = useFeedback((s) => s.close);
  const t = useT();
  const lang = useLang((s) => s.lang);
  const location = useLocation();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const [kind, setKind] = useState<Exclude<FeedbackKind, "dish" | "shop">>("idea");
  const [title, setTitle] = useState("");
  const [origin, setOrigin] = useState("");
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [startedAt, setStartedAt] = useState(0);
  const [missing, setMissing] = useState(false);
  const [status, setStatus] = useState<Status>({ state: "idle" });

  const isDish = mode === "dish";
  const isShop = mode === "shop";
  const linkOk = /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|fb\.watch|threads\.net|x\.com|twitter\.com)(\/|$)/i.test(link.trim());

  // Reset the form each time it opens, and remember where focus was.
  useEffect(() => {
    if (!mode) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setTitle("");
    setOrigin("");
    setLink("");
    setMessage("");
    setName("");
    setWebsite("");
    setKind("idea");
    setMissing(false);
    setStatus({ state: "idle" });
    setStartedAt(Date.now());
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>("input, textarea")?.focus());
  }, [mode]);

  const onClose = () => {
    close();
    returnFocus.current?.focus();
  };

  // Esc closes; Tab stays inside the dialog.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab" && panelRef.current) {
      const items = [...panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([tabindex='-1']), textarea")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
  };

  // Same minimums as the server (api/_lib/feedback.ts), so people see the reason before sending.
  const messageOk = message.trim().length >= 5;
  const required = isShop ? title.trim().length >= 2 && origin.trim().length >= 2 && linkOk : isDish ? title.trim().length >= 2 : messageOk;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!required) {
      setMissing(true);
      return;
    }
    setStatus({ state: "sending" });
    const res = await sendFeedback({
      kind: isShop ? "shop" : isDish ? "dish" : kind,
      title: isDish || isShop ? title : "",
      message,
      origin: isDish || isShop ? origin : undefined,
      link: isShop ? link.trim() : undefined,
      name,
      website,
      startedAt,
      lang,
      page: location.pathname,
    });
    if (res.ok) setStatus({ state: "done", url: res.url, test: !res.url && import.meta.env.DEV });
    else if (["title", "origin", "link", "message", "kind"].includes(res.error)) {
      setMissing(true);
      setStatus({ state: "idle" });
    } else setStatus({ state: "error", rate: res.error === "rate" });
  };

  const fallback = () => {
    if (isShop) return githubFallbackUrl(`Viral shop: ${title} (${origin})`, [`Shop: ${title}`, `Area: ${origin}`, `Post: ${link}`, message].filter(Boolean).join("\n\n"));
    const issueTitle = isDish ? `Dish request: ${title}` : `${t.feedback.kinds[kind]}: ${message.split("\n")[0].slice(0, 60)}`;
    const body = isDish ? [`Dish: ${title}`, origin && `From: ${origin}`, message].filter(Boolean).join("\n\n") : message;
    return githubFallbackUrl(issueTitle, body);
  };

  return createPortal(
    <AnimatePresence>
      {mode && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[3px] sm:items-center sm:px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={onKeyDown}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-[20px] border border-line bg-card shadow-panel sm:max-w-lg sm:rounded-[20px]"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6">
              <div>
                <h2 id={titleId} className="text-[19px]">{isShop ? t.feedback.shopTitle : isDish ? t.feedback.dishTitle : t.feedback.fbTitle}</h2>
                {status.state !== "done" && <p className="mt-1 text-sm text-muted">{isShop ? t.feedback.shopSub : isDish ? t.feedback.dishSub : t.feedback.fbSub}</p>}
              </div>
              <button type="button" onClick={onClose} aria-label={t.feedback.close} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-input-line text-subtle hover:bg-cream hover:text-ink">
                <X size={17} />
              </button>
            </div>

            {status.state === "done" ? (
              <div className="px-6 pb-6 pt-6 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full badge-ok" aria-hidden="true">
                  <CircleCheck size={24} />
                </span>
                <p className="mt-3 font-display text-lg font-semibold">{t.feedback.doneTitle}</p>
                <p className="mt-1 text-sm text-muted" role="status">{t.feedback.doneBody}</p>
                {status.test && <p className="mt-3 rounded-control bg-cream px-3 py-2 text-xs text-subtle">{t.feedback.doneTest}</p>}
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {status.url && (
                    <a href={status.url} target="_blank" rel="noreferrer" className="btn-ghost">
                      <ExternalLink size={16} /> {t.feedback.viewIssue}
                    </a>
                  )}
                  <button type="button" onClick={onClose} className="btn-primary">
                    {t.feedback.close}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <div className="space-y-4 px-6 pb-5 pt-5">
                  {isShop ? (
                    <>
                      <Field label={t.feedback.shopName} error={missing && title.trim().length < 2 ? t.feedback.errRequired : null}>
                        {(id, describedBy) => (
                          <input id={id} aria-describedby={describedBy} aria-invalid={missing && title.trim().length < 2} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t.feedback.shopNamePh} className={`${FIELD} h-11`} autoComplete="off" required />
                        )}
                      </Field>
                      <Field label={t.feedback.shopArea} error={missing && origin.trim().length < 2 ? t.feedback.errRequired : null}>
                        {(id, describedBy) => (
                          <input id={id} aria-describedby={describedBy} aria-invalid={missing && origin.trim().length < 2} value={origin} onChange={(e) => setOrigin(e.target.value)} maxLength={80} placeholder={t.feedback.shopAreaPh} className={`${FIELD} h-11`} autoComplete="off" required />
                        )}
                      </Field>
                      <Field label={t.feedback.shopLink} error={missing && !linkOk ? t.feedback.errLink : null}>
                        {(id, describedBy) => (
                          <input id={id} type="url" inputMode="url" aria-describedby={describedBy} aria-invalid={missing && !linkOk} value={link} onChange={(e) => setLink(e.target.value)} maxLength={300} placeholder="https://www.tiktok.com/@…" className={`${FIELD} h-11`} autoComplete="off" required />
                        )}
                      </Field>
                      <Field label={t.feedback.shopWhat}>
                        {(id) => <textarea id={id} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={3} placeholder={t.feedback.shopWhatPh} className={`${FIELD} resize-y py-2.5`} />}
                      </Field>
                    </>
                  ) : isDish ? (
                    <>
                      <Field label={t.feedback.dishName} error={missing && title.trim().length < 2 ? t.feedback.errRequired : null}>
                        {(id, describedBy) => (
                          <input id={id} aria-describedby={describedBy} aria-invalid={missing && title.trim().length < 2} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t.feedback.dishNamePh} className={`${FIELD} h-11`} autoComplete="off" required />
                        )}
                      </Field>
                      <Field label={t.feedback.origin}>
                        {(id) => <input id={id} value={origin} onChange={(e) => setOrigin(e.target.value)} maxLength={80} placeholder={t.feedback.originPh} className={`${FIELD} h-11`} autoComplete="off" />}
                      </Field>
                      <Field label={t.feedback.dishAbout}>
                        {(id) => <textarea id={id} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={3} placeholder={t.feedback.dishAboutPh} className={`${FIELD} resize-y py-2.5`} />}
                      </Field>
                    </>
                  ) : (
                    <>
                      <div role="radiogroup" aria-label={t.feedback.kind}>
                        <p className="text-sm font-medium" aria-hidden="true">{t.feedback.kind}</p>
                        <div className="seg mt-1.5">
                          {(Object.keys(t.feedback.kinds) as (keyof typeof t.feedback.kinds)[]).map((k) => (
                            <button key={k} type="button" role="radio" aria-checked={kind === k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                              {t.feedback.kinds[k]}
                            </button>
                          ))}
                        </div>
                      </div>
                      <Field label={t.feedback.message} error={missing && !messageOk ? (message.trim() ? t.feedback.errShort : t.feedback.errRequired) : null}>
                        {(id, describedBy) => (
                          <textarea id={id} aria-describedby={describedBy} aria-invalid={missing && !messageOk} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={5} placeholder={t.feedback.messagePh} className={`${FIELD} resize-y py-2.5`} required />
                        )}
                      </Field>
                    </>
                  )}
                  <Field label={t.feedback.name}>
                    {(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t.feedback.namePh} className={`${FIELD} h-11`} autoComplete="nickname" />}
                  </Field>

                  {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
                  <input type="text" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

                  <p className="note note-warn">
                    <TriangleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
                    {t.feedback.publicNote}
                  </p>

                  {status.state === "error" && (
                    <div role="alert" className="note note-error">
                      {status.rate ? t.feedback.errRate : t.feedback.errFailed}{" "}
                      {!status.rate && (
                        <a href={fallback()} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">
                          {t.feedback.errFallback}
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 border-t border-row-line bg-inset px-6 py-3.5 sm:rounded-b-[20px]">
                  <button type="button" onClick={onClose} className="btn-ghost">
                    {t.feedback.cancel}
                  </button>
                  <button type="submit" className="btn-primary min-w-24" disabled={status.state === "sending"}>
                    {status.state === "sending" ? t.feedback.sending : t.feedback.send}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function Field({ label, error, children }: { label: string; error?: string | null; children: (id: string, describedBy?: string) => React.ReactNode }) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children(id, error ? errId : undefined)}
      {error && (
        <p id={errId} className="mt-1 text-xs text-tomato-ink">
          {error}
        </p>
      )}
    </div>
  );
}
