/**
 * Retreats and workshops people can book. The list lives in src/content/events.json, which Elena edits
 * through the admin page (/admin/, see public/admin/config.yml). The site worker reads the same file
 * to work out prices and places, so the price a visitor pays always comes from here, never from the page.
 */
import data from "@/content/events.json";
import type { Locale } from "@/i18n/config";
import { features } from "@/lib/features";

export type Translated = Partial<Record<Locale, string>> & { en: string };

export type EventOption = {
  id: string;
  label: Translated;
  /** extra: added to the price; depositExtra: added to the deposit (e.g. a second guest). */
  choices: { id: string; label: Translated; extra: number; depositExtra?: number }[];
};

export type BookableEvent = {
  kind: "retreat" | "workshop";
  slug: string;
  /** book: pay straight away; apply: send an application first, Elena replies and arranges payment. */
  mode: "book" | "apply";
  /** Shows an "Example" label: a placeholder event, not a real date. */
  example?: boolean;
  /** Hidden from the site when true (kept in the admin for later). */
  hidden?: boolean;
  /** Open for booking on the live site. The others only show in the preview and demo (and the worker won't book them). */
  live?: boolean;
  region: Translated;
  text: Translated;
  /** What the price includes, one item per line. */
  included?: Translated;
  dates: Translated;
  start: string;
  end: string;
  price: number;
  /** 0 means full payment only. */
  deposit: number;
  /** How many bookings fit (not people). 1 means whoever books has the date to themselves. */
  places: number;
  /** Photo shown with the date on the booking page (path under /public). */
  image?: string;
  /** More photos (the house, the rooms, the area), in a grid under the booking form. The first one is shown large. */
  gallery?: { src: string; focus?: string }[];
  options: EventOption[];
};

export const events = (data.events as BookableEvent[]).filter((event) => !event.hidden && (features.preview || event.live));
export const bookingTerms = data.terms as Translated;

export const eventsOfKind = (kind: BookableEvent["kind"]) =>
  events.filter((event) => event.kind === kind).sort((a, b) => a.start.localeCompare(b.start));

export const findEvent = (slug: string) => events.find((event) => event.slug === slug);

/** The text in the page's language, or English when it hasn't been translated yet. */
export const t = (text: Translated, locale: Locale) => text[locale] || text.en;

const numberLocales: Record<Locale, string> = { en: "en-GB", de: "de-AT", sk: "sk-SK", it: "it-IT" };

export const money = (amount: number, locale: Locale) =>
  new Intl.NumberFormat(numberLocales[locale], {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);

/** Fills "{name}" placeholders in a dictionary string. */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));

/**
 * The next retreat or workshop that has not ended yet, as of when the site was built (the site is rebuilt
 * whenever Elena saves in the admin). Undefined when none is coming up.
 */
export const nextOfKind = (kind: BookableEvent["kind"]) => {
  const today = new Date().toISOString().slice(0, 10);
  return eventsOfKind(kind).find((event) => event.end >= today);
};
