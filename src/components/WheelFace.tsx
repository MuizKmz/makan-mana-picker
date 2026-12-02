import { useId, type Ref } from "react";
import { wheelLines } from "../lib/wheel";

/**
 * The wheel, drawn as a game-show wheel: graphite rim with light bulbs,
 * shaded slices that turn, and a fixed gloss on top so the face looks curved.
 * Used by the real spinner (SpinWheel) and the 3D wheel on Home.
 */

export const SIZE = 400;
export const C = SIZE / 2;
/** Radius of the slices; the rim sits outside this. */
export const R = 174;
const RIM = 196;
const BULBS = 24;

/** Slice colours. Every label/fill pair passes WCAG AA (4.5:1). */
export const SLICE_COLOURS = [
  { fill: "#F97336", text: "#18181B" },
  { fill: "#FFF4E8", text: "#18181B" },
  { fill: "#EF5350", text: "#18181B" },
  { fill: "#FFD98E", text: "#18181B" },
  { fill: "#3F7D4E", text: "#FFFFFF" },
  { fill: "#FFF4E8", text: "#18181B" },
  { fill: "#C2410C", text: "#FFFFFF" },
  { fill: "#FFE2C7", text: "#18181B" },
];

export interface Slice {
  key: string;
  emoji: string;
  /** Leave out for an emoji-only wheel. */
  name?: string;
}

export function polar(angleDeg: number, radius: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [C + radius * Math.cos(a), C + radius * Math.sin(a)];
}

function wedge(start: number, end: number) {
  const [x1, y1] = polar(start, R);
  const [x2, y2] = polar(end, R);
  const large = end - start > 180 ? 1 : 0;
  return `M ${C} ${C} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
}

interface Props {
  slices: Slice[];
  /** The group that turns: SpinWheel animates it. */
  turnRef?: Ref<SVGGElement>;
  /** Bulbs chase quickly (while spinning) instead of twinkling. */
  busy?: boolean;
  /** Class on the turning group, e.g. a slow idle rotation. */
  turnClassName?: string;
  className?: string;
  label?: string;
}

export function WheelFace({ slices, turnRef, busy = false, turnClassName, className, label }: Props) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `${uid}-${name}`;
  const n = Math.max(slices.length, 1);
  const seg = 360 / n;
  const emojiOnly = slices.every((s) => !s.name);

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        {/* Rim: graphite, lighter at the top like light from above. */}
        <linearGradient id={id("rim")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A4A52" />
          <stop offset="0.5" stopColor="#232328" />
          <stop offset="1" stopColor="#0E0E11" />
        </linearGradient>
        <linearGradient id={id("bevel")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F5B64C" />
          <stop offset="0.5" stopColor="#C2410C" />
          <stop offset="1" stopColor="#7A2A08" />
        </linearGradient>
        {/* Curvature: a touch lighter in the middle, darker toward the rim. */}
        <radialGradient id={id("shade")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.9" stopColor="#000" stopOpacity="0.1" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </radialGradient>
        {/* Gloss: a soft highlight over the top-left, fixed while the slices turn. */}
        <linearGradient id={id("gloss")} x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("bulb")} cx="0.4" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#FFFDF3" />
          <stop offset="0.5" stopColor="#FFE7A8" />
          <stop offset="1" stopColor="#F5B64C" />
        </radialGradient>
        <filter id={id("glow")} x="-1" y="-1" width="3" height="3">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
        <clipPath id={id("face")}>
          <circle cx={C} cy={C} r={R} />
        </clipPath>
      </defs>

      {/* Rim and a thin orange bevel inside it */}
      <circle cx={C} cy={C} r={RIM} fill={`url(#${id("rim")})`} />
      <circle cx={C} cy={C} r={RIM - 1} fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="1.5" />
      <circle cx={C} cy={C} r={R + 3} fill={`url(#${id("bevel")})`} />

      {/* Turning slices */}
      <g ref={turnRef} className={turnClassName} style={{ transformOrigin: "50% 50%", transformBox: "view-box" }}>
        <g clipPath={`url(#${id("face")})`}>
          {slices.length <= 1 ? (
            <circle cx={C} cy={C} r={R} fill={SLICE_COLOURS[0].fill} />
          ) : (
            slices.map((s, i) => (
              <path key={s.key} d={wedge(i * seg, (i + 1) * seg)} fill={SLICE_COLOURS[i % SLICE_COLOURS.length].fill} stroke="#fff" strokeOpacity="0.85" strokeWidth="2" />
            ))
          )}
        </g>
        {slices.map((s, i) => {
          const colour = SLICE_COLOURS[i % SLICE_COLOURS.length];
          const mid = (i + 0.5) * seg;
          const flip = mid > 0 && mid < 180;
          const lines = s.name ? wheelLines(s.name) : [];
          const labelY = C - R + 50;
          return (
            <g key={`label-${s.key}`} transform={`rotate(${mid} ${C} ${C})`}>
              <text x={C} y={emojiOnly ? C - R + 66 : C - R + 34} textAnchor="middle" fontSize={emojiOnly ? 52 : 24} aria-hidden="true">
                {s.emoji}
              </text>
              {lines.length > 0 && (
                <text
                  x={C}
                  y={labelY}
                  textAnchor={flip ? "end" : "start"}
                  dominantBaseline="middle"
                  fontSize={lines.length > 1 ? 11.5 : 12.5}
                  fontWeight={600}
                  fill={colour.text}
                  transform={`rotate(${flip ? -90 : 90} ${C} ${labelY})`}
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {lines.map((line, li) => (
                    <tspan key={li} x={C} dy={li === 0 ? (lines.length > 1 ? "-0.55em" : "0") : "1.1em"}>
                      {line}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Fixed light: curvature shade and gloss */}
      <circle cx={C} cy={C} r={R} fill={`url(#${id("shade")})`} pointerEvents="none" />
      <path
        d={`M ${C - R * 0.92} ${C - R * 0.05} A ${R * 0.98} ${R * 0.98} 0 0 1 ${C + R * 0.55} ${C - R * 0.8} Q ${C - R * 0.05} ${C - R * 0.42} ${C - R * 0.92} ${C - R * 0.05} Z`}
        fill={`url(#${id("gloss")})`}
        pointerEvents="none"
      />

      {/* Light bulbs on the rim: they twinkle, and chase while the wheel spins. */}
      <g className={busy ? "wheel-bulbs is-busy" : "wheel-bulbs"}>
        {Array.from({ length: BULBS }).map((_, i) => {
          const [x, y] = polar(i * (360 / BULBS), (RIM + R + 3) / 2);
          return (
            <g key={i} className={i % 2 ? "bulb bulb-b" : "bulb bulb-a"}>
              <circle cx={x} cy={y} r={6} fill="#FFD98E" filter={`url(#${id("glow")})`} className="bulb-halo" />
              <circle cx={x} cy={y} r={3.6} fill={`url(#${id("bulb")})`} stroke="#7A2A08" strokeOpacity="0.5" strokeWidth="0.6" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
