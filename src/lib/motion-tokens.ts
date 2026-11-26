/** Shared motion values (durations in seconds), so animated components feel like one family. */
export const motionTokens = {
  duration: { instant: 0.05, fast: 0.15, standard: 0.25 },
  ease: {
    standard: [0.4, 0, 0.2, 1],
    enter: [0.22, 1, 0.36, 1],
  },
  spring: {
    snappy: { type: "spring", stiffness: 500, damping: 32 },
    smooth: { type: "spring", stiffness: 260, damping: 32, mass: 1 },
  },
  blur: { subtle: 4 },
} as const;
