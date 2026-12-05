export type Unit = "ml" | "g" | "pcs";

export interface Store {
  id: string;
  name: string;
  color: string; // hex, used for badges
  mine?: boolean; // true when the person viewing added it (set per viewer by the server)
}

export interface Item {
  id: string;
  name: string;
  nameTh?: string;
  brand: string;
  category: string;
  size: number; // quantity per pack, in `unit`
  unit: Unit;
  barcode?: string;
  emoji?: string;
  imageUrl?: string;
  attributes: Record<string, string>; // free-form specs so we can review "anything"
  createdAt: string;
  mine?: boolean;
}

export interface Price {
  id: string;
  itemId: string;
  storeId: string;
  price: number; // THB
  promo?: string;
  date: string; // ISO date the price was seen
  mine?: boolean;
}

export interface Review {
  id: string;
  itemId: string;
  rating: number; // 1-5
  title: string;
  body: string;
  author: string;
  storeId?: string;
  date: string;
  mine?: boolean;
}

export interface DB {
  version: number;
  stores: Store[];
  items: Item[];
  prices: Price[];
  reviews: Review[];
  compare: string[]; // item ids queued for comparison
  list: ListEntry[]; // personal shopping list (this browser only)
}

export interface ListEntry {
  itemId: string;
  qty: number;
}
