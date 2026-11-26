import type { ViralShop } from "../types/viral";
import data from "../data/viral-shops.json";

/**
 * Community-curated list of viral shops. Every entry links to its source post.
 * Newest first, so fresh listings lead.
 */
const shops = (data as ViralShop[]).slice().sort((a, b) => b.addedOn.localeCompare(a.addedOn));

export const viralService = {
  all(): ViralShop[] {
    return shops;
  },
  forDish(dishId: string): ViralShop[] {
    return shops.filter((s) => s.dishes.includes(dishId));
  },
};
