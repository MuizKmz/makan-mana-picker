import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useToast } from "../store/useToast";

/** Small white toast card (Zora style): round tick badge, message, hairline and soft shadow. */
export function Toaster() {
  const toasts = useToast((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-3 card py-2.5 pl-2.5 pr-4 text-sm font-medium text-ink shadow-panel"
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full badge-ok" aria-hidden="true">
              <Check size={15} />
            </span>
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
