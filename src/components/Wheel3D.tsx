import { useRef } from "react";
import { foodService } from "../services/foodService";
import { WheelFace } from "./WheelFace";

const DISHES = ["nasi-lemak", "ramen", "satay", "pizza-margherita", "roti-canai", "tacos", "char-kway-teow", "burger"];
const EDGE_LAYERS = 14;

/**
 * Decorative 3D wheel: the wheel face tilted in perspective, sitting on stacked layers that form a solid edge.
 * The slices turn slowly; the tilt leans a little toward the mouse. Hidden from screen readers.
 */
export function Wheel3D({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const slices = DISHES.map((id) => foodService.get(id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((d) => ({ key: d.id, emoji: d.emoji }));

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    ref.current.style.setProperty("--tilt-x", `${(-y * 10).toFixed(2)}deg`);
    ref.current.style.setProperty("--tilt-y", `${(x * 12).toFixed(2)}deg`);
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--tilt-x", "0deg");
    ref.current?.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <div ref={ref} className={`wheel3d relative ${className}`} onPointerMove={onMove} onPointerLeave={onLeave} aria-hidden="true">
      {/* Shadow on the "floor" */}
      <div className="absolute rounded-[50%]" style={{ left: "8%", right: "8%", bottom: "-6%", height: "16%", background: "rgb(0 0 0 / 0.35)", filter: "blur(24px)" }} />

      <div className="wheel3d-body aspect-square w-full">
        {Array.from({ length: EDGE_LAYERS }).map((_, i) => (
          <div key={i} className="wheel3d-edge" style={{ transform: `translateZ(${-(i + 1) * 1.6}px)`, filter: `brightness(${1 - i * 0.03})` }} />
        ))}

        <WheelFace slices={slices} turnClassName="wheel-idle" className="absolute inset-0 h-full w-full" />

        {/* Hub and pointer float just above the face. */}
        <div className="wheel-hub absolute rounded-full" style={{ left: "50%", top: "50%", width: "22%", height: "22%", transform: "translate(-50%, -50%) translateZ(3px)" }} />
        <svg viewBox="0 0 48 60" className="absolute" style={{ left: "50%", top: "-8%", width: "11%", transform: "translateX(-50%) translateZ(5px)" }}>
          <defs>
            <linearGradient id="pin3d-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF4E8" />
              <stop offset="1" stopColor="#E9E3DC" />
            </linearGradient>
          </defs>
          <path d="M24 58 L7 22 A18 18 0 1 1 41 22 Z" fill="url(#pin3d-fill)" stroke="#18181B" strokeOpacity="0.35" strokeWidth="1.5" />
          <circle cx="24" cy="18" r="6" fill="#C2410C" />
        </svg>
      </div>
    </div>
  );
}
