import { Link } from "react-router";
import { Dices, Flame, MapPin, Search, type LucideIcon } from "lucide-react";
import { useT } from "../i18n";
import { cn } from "./ui/Card";

/**
 * Makan Mana's four "modules", each with its own colour, like the Zora MES module tiles.
 * The order matches t.home.quick.
 */
export const MODULES: { to: string; icon: LucideIcon; mesh: string }[] = [
  { to: "/putar", icon: Dices, mesh: "mesh-orange" },
  { to: "/cari", icon: Search, mesh: "mesh-blue" },
  { to: "/dekat", icon: MapPin, mesh: "mesh-teal" },
  { to: "/viral", icon: Flame, mesh: "mesh-red" },
];

interface Props {
  index: number;
  size?: "lg" | "sm";
  onClick?: () => void;
  className?: string;
}

/** Gradient mesh tile: round icon badge at the top, title and one line underneath. */
export function ModuleTile({ index, size = "lg", onClick, className }: Props) {
  const t = useT();
  const { to, icon: Icon, mesh } = MODULES[index];
  const copy = t.home.quick[index];
  const big = size === "lg";
  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        "mesh group flex flex-col justify-between rounded-tile shadow-card transition-[box-shadow,transform] duration-200 ease-house hover:shadow-lift active:scale-[0.98]",
        mesh,
        big ? "min-h-36 p-4 sm:min-h-40" : "min-h-28 p-3",
        className
      )}
    >
      <span className="mesh-badge" aria-hidden="true">
        <Icon size={big ? 18 : 16} />
      </span>
      <span className="mt-4 block">
        <span className={cn("block font-display font-semibold leading-tight", big ? "text-[17px]" : "text-[15px]")}>{copy.title}</span>
        <span className={cn("mt-0.5 block text-white/80", big ? "text-[13px]" : "text-xs")}>{copy.body}</span>
      </span>
    </Link>
  );
}
