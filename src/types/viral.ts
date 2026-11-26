export const MY_STATES = [
  "Johor",
  "Kedah",
  "Kelantan",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Perak",
  "Perlis",
  "Pulau Pinang",
  "Sabah",
  "Sarawak",
  "Selangor",
  "Terengganu",
  "Kuala Lumpur",
  "Putrajaya",
  "Labuan",
] as const;

export type MyState = (typeof MY_STATES)[number];

/** A real shop that went viral. Every entry must link to the post that proves it. */
export interface ViralShop {
  /** lowercase-kebab-case, e.g. "nasi-lemak-wanjo-kg-baru" */
  id: string;
  name: string;
  /** Town or neighbourhood, e.g. "Mount Austin, Johor Bahru" */
  area: string;
  state: MyState;
  /** Dish ids from dishes.json this shop is known for. */
  dishes: string[];
  /** The TikTok / Instagram / YouTube / Facebook post that made it viral. */
  source: string;
  /** Optional Google Maps link to the exact shop. */
  maps?: string;
  /** YYYY-MM-DD, the day it was added to the list. */
  addedOn: string;
  /** Optional one-line note in Malay and English, e.g. what to order or queue times. */
  note?: string;
  noteEn?: string;
}
