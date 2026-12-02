import { useEffect, useRef } from "react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import type { Dish } from "../types/food";
import { useT } from "../i18n";
import { WheelFace } from "./WheelFace";

interface Props {
  dishes: Dish[];
  /** Index in `dishes` to land on. Changing `spinKey` starts a spin. */
  targetIndex: number;
  spinKey: number;
  onDone: () => void;
  onCenterClick?: () => void;
  disabled?: boolean;
}

export function SpinWheel({ dishes, targetIndex, spinKey, onDone, onCenterClick, disabled }: Props) {
  const [scope, animate] = useAnimate<SVGGElement>();
  const rotation = useRef(0);
  const reduce = useReducedMotion();
  const t = useT();
  const n = Math.max(dishes.length, 1);
  const seg = 360 / n;

  useEffect(() => {
    if (spinKey === 0 || dishes.length === 0) return;
    const centre = (targetIndex + 0.5) * seg;
    const current = rotation.current;
    // Land the target segment's centre under the pointer at the top, with a little jitter.
    const jitter = (Math.random() - 0.5) * seg * 0.5;
    const restAngle = ((-centre + jitter) % 360 + 360) % 360;
    const base = current - (current % 360);
    const turns = reduce ? 0 : 6;
    let next = base + turns * 360 + restAngle;
    if (next <= current) next += 360;
    rotation.current = next;

    const controls = animate(
      scope.current,
      { rotate: next },
      reduce ? { duration: 0.2 } : { duration: 4.2, ease: [0.11, 0.72, 0.12, 1] }
    );
    controls.then(onDone);
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinKey]);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[26rem]">
      {/* Soft floor shadow, so the wheel sits on the page. */}
      <div aria-hidden="true" className="absolute inset-x-[12%] -bottom-3 h-8 rounded-[50%] bg-black/25 blur-xl" />

      {/* Pointer: a glossy orange pin at the top. */}
      <svg viewBox="0 0 48 60" className="absolute left-1/2 top-[-10px] z-10 w-11 -translate-x-1/2 drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)]" aria-hidden="true">
        <defs>
          <linearGradient id="pin-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFAD72" />
            <stop offset="0.55" stopColor="#E85D24" />
            <stop offset="1" stopColor="#973309" />
          </linearGradient>
        </defs>
        <path d="M24 58 L7 22 A18 18 0 1 1 41 22 Z" fill="url(#pin-fill)" stroke="#5C1F06" strokeOpacity="0.5" strokeWidth="1" />
        <circle cx="24" cy="18" r="7" fill="#FFF4E8" />
        <circle cx="24" cy="18" r="3" fill="#C2410C" />
        <path d="M13 12 A13 13 0 0 1 27 6" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      {/* The solid drop-shadow gives the wheel a visible edge (thickness) below the face. */}
      <WheelFace
        slices={dishes.map((d) => ({ key: d.id, emoji: d.emoji, name: d.name }))}
        turnRef={scope}
        busy={Boolean(disabled) && spinKey > 0}
        label={t.picker.wheelLabel}
        className="relative h-full w-full [filter:drop-shadow(0_7px_0_#2A1206)_drop-shadow(0_18px_22px_rgba(0,0,0,0.22))]"
      />

      <motion.button
        type="button"
        onClick={onCenterClick}
        disabled={disabled}
        whileHover={disabled ? undefined : { scale: 1.05 }}
        whileTap={disabled ? undefined : { scale: 0.94, y: 2 }}
        className="wheel-hub absolute left-1/2 top-1/2 grid h-[23%] w-[23%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-display text-sm font-semibold text-brand-active disabled:cursor-wait sm:text-base"
      >
        {disabled ? "…" : t.picker.center}
      </motion.button>
    </div>
  );
}
