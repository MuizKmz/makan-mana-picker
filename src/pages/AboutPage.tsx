import { Link } from "react-router";
import { CookingPot, MessageSquare } from "lucide-react";
import { Page } from "../layouts/Page";
import { foodService } from "../services/foodService";
import { useT } from "../i18n";
import { useFeedback } from "../store/useFeedback";

export default function AboutPage() {
  const t = useT();
  const count = foodService.all().length;
  const openFeedback = useFeedback((s) => s.open);
  return (
    <Page title={t.about.title}>
      <section className="container-page max-w-3xl pt-8 md:pt-12">
        <h1 className="text-3xl font-semibold sm:text-4xl">{t.about.headline}</h1>
        <div className="mt-6 space-y-5 text-lg leading-relaxed text-ink-soft">
          <p>{t.about.p1(count)}</p>
          <p>{t.about.p2}</p>
          <p>{t.about.p3}</p>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => openFeedback("dish")} className="glow-card flex items-start gap-4 p-5 text-left hover:border-input-strong hover:shadow-lift">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-brand-light text-orange-ink ring-1 ring-inset ring-brand-line">
              <CookingPot size={20} />
            </span>
            <span>
              <span className="block font-semibold">{t.about.addTitle}</span>
              <span className="block text-sm text-muted">{t.about.addBody}</span>
            </span>
          </button>
          <button type="button" onClick={() => openFeedback("feedback")} className="glow-card flex items-start gap-4 p-5 text-left hover:border-input-strong hover:shadow-lift">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-cream text-ink-soft ring-1 ring-inset ring-line">
              <MessageSquare size={20} />
            </span>
            <span>
              <span className="block font-semibold">{t.about.fbTitle}</span>
              <span className="block text-sm text-muted">{t.about.fbBody}</span>
            </span>
          </button>
        </div>

        <Link to="/putar" className="btn-primary mt-10">
          {t.about.cta}
        </Link>
      </section>
    </Page>
  );
}
