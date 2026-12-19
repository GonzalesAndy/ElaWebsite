/**
 * The four ways to work with Elena, as they appear on the booking page (/book/) and their own pages
 * (/book/sessions/, /book/masterclass/, /book/workshops/, /book/retreats/). Their names and texts come from
 * the dictionaries (offers.items, in this order); here are only their addresses and photos.
 * Stock photos are listed in src/content/image-sources.md.
 */
export const products = ["sessions", "masterclass", "workshops", "retreats"] as const;
export type Product = (typeof products)[number];

export type ProductPhoto = { src: string; focus?: string };

export const productPhotos: Record<Product, { cover: ProductPhoto; gallery: ProductPhoto[] }> = {
  sessions: {
    cover: { src: "/images/stock/sessions-lake-bench.webp", focus: "45% 55%" },
    gallery: [
      { src: "/images/programs/relationships.webp", focus: "60% 50%" },
      { src: "/images/portrait.jpg", focus: "50% 35%" },
      { src: "/images/spoleto-room.webp", focus: "50% 60%" },
      { src: "/images/journey/08-vienna.webp", focus: "50% 70%" },
    ],
  },
  masterclass: {
    cover: { src: "/images/stock/masterclass-journal.webp", focus: "55% 50%" },
    gallery: [
      { src: "/images/programs/program-1.webp", focus: "50% 60%" },
      { src: "/images/programs/program-2.webp", focus: "50% 60%" },
      { src: "/images/programs/relationships.webp", focus: "60% 50%" },
      { src: "/images/programs/program-3.webp", focus: "60% 60%" },
    ],
  },
  workshops: {
    cover: { src: "/images/workshops-yoga-terrace.webp", focus: "45% 60%" },
    gallery: [
      { src: "/images/journey/03-tamil-nadu.webp", focus: "50% 35%" },
      { src: "/images/stock/workshops-meditation-group.webp", focus: "40% 50%" },
      { src: "/images/stock/workshops-painting.webp", focus: "55% 50%" },
    ],
  },
  retreats: {
    cover: { src: "/images/pilgrimage/1-assisi.webp", focus: "50% 50%" },
    gallery: [
      { src: "/images/pilgrimage/3-foligno.webp", focus: "50% 45%" },
      { src: "/images/stock/retreats-umbria-road.webp", focus: "50% 65%" },
      { src: "/images/pilgrimage/st-francis.webp", focus: "50% 30%" },
      { src: "/images/pilgrimage/2-spello.webp", focus: "50% 55%" },
      { src: "/images/stock/orvieto-square.webp", focus: "50% 55%" },
    ],
  },
};
