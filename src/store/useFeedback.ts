import { create } from "zustand";

export type FeedbackMode = "dish" | "shop" | "feedback";

interface FeedbackState {
  mode: FeedbackMode | null;
  open: (mode: FeedbackMode) => void;
  close: () => void;
}

/** Which feedback form is open, so any page (About, footer) can open it. */
export const useFeedback = create<FeedbackState>((set) => ({
  mode: null,
  open: (mode) => set({ mode }),
  close: () => set({ mode: null }),
}));
