/**
 * The four ways to work with Elena, as they appear on the booking page (/book/) and their own pages
 * (/book/sessions/, /book/masterclass/, /book/workshops/, /book/retreats/). Their names and texts come from
 * the dictionaries (offers.items, in this order); here are only their addresses and cover photos.
 * Stock photos are listed in src/content/image-sources.md.
 */
export const products = ["sessions", "masterclass", "workshops", "retreats"] as const;
export type Product = (typeof products)[number];

export type ProductPhoto = { src: string; focus?: string };

export const productPhotos: Record<Product, { cover: ProductPhoto }> = {
  sessions: { cover: { src: "/images/sessions-fountain.webp", focus: "40% 36%" } },
  masterclass: { cover: { src: "/images/stock/masterclass-journal.webp", focus: "55% 50%" } },
  workshops: { cover: { src: "/images/workshops-yoga-terrace.webp", focus: "45% 60%" } },
  retreats: { cover: { src: "/images/pilgrimage/1-assisi.webp", focus: "50% 50%" } },
};
