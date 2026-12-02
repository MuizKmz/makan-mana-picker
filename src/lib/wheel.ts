const LINE = 11;

/**
 * Wheel label in one or two lines, so long names like "Taiwanese Beef Noodles" fit without "…".
 * Text in brackets is dropped ("Ais Kacang (ABC)" -> "Ais Kacang").
 */
export function wheelLines(name: string): string[] {
  const clean = name.replace(/\s*\(.*?\)\s*/g, " ").trim();
  if (clean.length <= LINE) return [clean];
  const words = clean.split(/\s+/);
  // Pick the split that keeps the longer line shortest.
  let best: string[] = [clean];
  let bestLen = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const len = Math.max(a.length, b.length);
    if (len < bestLen) {
      best = [a, b];
      bestLen = len;
    }
  }
  return best.map((line) => (line.length > LINE + 2 ? `${line.slice(0, LINE)}…` : line));
}
