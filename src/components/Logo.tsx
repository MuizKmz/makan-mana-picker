import { Link } from "react-router";
import { useT } from "../i18n";

/**
 * The Makan Mana? logo from the brand kit (files in public/brand, sources in brand/).
 * "line": one-line wordmark with the "?" (navbar). "side": the cowboy next to the name (footer).
 * Each version has a light and a dark file; the dark one shows when <html> has the "dark" class.
 */
const FILES = {
  line: { light: "/brand/makan-mana-logo-line.svg", dark: "/brand/makan-mana-logo-line-dark.svg", ratio: 1253.25 / 256 },
  side: { light: "/brand/makan-mana-logo-side.svg", dark: "/brand/makan-mana-logo-side-dark.svg", ratio: 672.61 / 256 },
};

interface Props {
  variant?: keyof typeof FILES;
  /** Height in pixels; the width follows the logo's shape. Kit minimums: line 28 px, side 40 px. */
  height?: number;
  className?: string;
}

export function Logo({ variant = "line", height = 30, className = "" }: Props) {
  const t = useT();
  const file = FILES[variant];
  const size = { height, width: Math.round(height * file.ratio) };
  return (
    <Link to="/" className={`inline-flex shrink-0 items-center ${className}`} aria-label={t.nav.homeLink}>
      <img src={file.light} alt="" {...size} className="block dark:hidden" />
      <img src={file.dark} alt="" {...size} className="hidden dark:block" />
    </Link>
  );
}
