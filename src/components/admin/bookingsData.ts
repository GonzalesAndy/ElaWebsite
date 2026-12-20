/* Shapes of /api/bookings (cloudflare/bookings-overview.js) and the formatting the bookings page shares. */

export type Balance = { url: string };
export type Entry = {
  id: string;
  bookedAt: string;
  type: "book" | "apply" | "waitlist" | "buy";
  status: "paid" | "applied" | "waiting" | "cancelled";
  name: string;
  email: string;
  phone: string;
  notes: string;
  choices: string[];
  payment: "deposit" | "full" | null;
  total: number;
  paid: number;
  refunded: number;
  due: number;
  language: string;
  balance?: Balance;
  /** The guest's payments in the Stripe dashboard, where refunds are made. */
  stripeUrl?: string;
};
export type Money = { received: number; due: number };
export type BookableEvent = Money & {
  slug: string;
  kind: "retreat" | "workshop";
  title: string;
  image: string;
  dates: string;
  start: string;
  end: string;
  mode: "book" | "apply";
  hidden: boolean;
  example: boolean;
  places: number;
  left: number;
  entries: Entry[];
};
export type Attendee = { name: string; email: string; timeZone: string };
export type Session = {
  id: string;
  uid: string;
  title: string;
  start: string;
  end: string;
  duration: number;
  status: string;
  attendees: Attendee[];
  note: string;
  cancellationReason: string;
  meetingUrl: string;
  location: string;
};
export type Sessions = {
  connected: boolean;
  error?: boolean;
  upcoming: Session[];
  unconfirmed: Session[];
  past: Session[];
  cancelled: Session[];
};
export type Overview = {
  updatedAt: string;
  events: BookableEvent[];
  masterclass: Money & { title: string; price: number; entries: Entry[] };
  removed: (Money & { slug: string; title: string; entries: Entry[] })[];
  sessions: Sessions;
  links: boolean;
};

export const euro = (amount: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
export const day = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
export const weekday = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
export const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const today = () => new Date().toISOString().slice(0, 10);

const statusOrder = { paid: 0, applied: 1, waiting: 2, cancelled: 3 } as const;
export const sortEntries = (entries: Entry[]) =>
  [...entries].sort((a, b) => statusOrder[a.status] - statusOrder[b.status] || a.bookedAt.localeCompare(b.bookedAt));

/** Cancelled bookings stay listed, but aren't counted. */
export const active = (entries: Entry[]) => entries.filter((e) => e.status !== "cancelled");

export function statusText(entry: Entry) {
  if (entry.status === "cancelled") return "Cancelled";
  if (entry.status === "applied") return "Applied";
  if (entry.status === "waiting") return "Waiting list";
  if (entry.type === "buy") return "Paid";
  return entry.due > 0 ? `Deposit paid · ${euro(entry.due)} due` : "Paid in full";
}

/** The rest of a deposit booking is due 30 days before the event (booking terms). */
export const restDueBy = (start: string) => {
  const date = new Date(`${start}T00:00:00`);
  date.setDate(date.getDate() - 30);
  return date;
};
