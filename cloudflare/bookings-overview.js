/**
 * GET /api/bookings → everything Elena has been booked for, for her private bookings page (/bookings/):
 *   retreats and workshops (from the bookings table, by event), masterclass purchases, and upcoming
 *   individual sessions from Cal.com.
 *
 * Private: the page sends the key from Elena's link (elarepka.com/bookings/#key=…) as "Authorization: Bearer …",
 * and only the exact BOOKINGS_KEY gets an answer. Without the secret set, everyone gets 403.
 *
 * Secrets (`npx wrangler secret put <NAME>`; locally in .dev.vars):
 *   BOOKINGS_KEY  the key in Elena's private link: long and random, e.g.
 *                 node -e 'console.log(require("crypto").randomBytes(32).toString("base64url"))'
 *                 Setting a new one makes the old link stop working.
 *   CAL_API_KEY   Cal.com API key (Settings > Developer > API keys), for the sessions list
 */
import content from "../src/content/events.json";
import shop from "../src/content/shop.json";
import { balanceLink, linksOn } from "./booking.js";

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });

export async function bookingsOverview(request, env) {
  if (request.method !== "GET") return json({ error: "method not allowed" }, 405);
  if (!(await hasKey(request, env).catch(() => false))) return json({ error: "not allowed" }, 403);

  const origin = new URL(request.url).origin;
  const rows = env.DB
    ? (
        await env.DB.prepare(
          `SELECT id, created_at, event, type, status, name, email, phone, notes, choices, payment, total, paid, refunded, customer, locale
           FROM bookings WHERE status != 'pending' ORDER BY created_at DESC`,
        ).all()
      ).results
    : [];
  const dashboard = `https://dashboard.stripe.com${env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? "/test" : ""}`;
  const entry = async (row) => ({
    id: row.id,
    bookedAt: row.created_at,
    type: row.type, // book | apply | waitlist | buy
    status: row.status, // paid | applied | waiting | cancelled (everything refunded)
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    notes: row.notes || "",
    choices: row.choices ? row.choices.split("; ") : [],
    payment: row.payment, // deposit | full
    total: row.total ?? 0,
    paid: row.paid ?? 0,
    refunded: row.refunded ?? 0,
    due: row.type === "book" && row.status === "paid" ? Math.max(0, (row.total ?? 0) - (row.paid ?? 0)) : 0,
    language: row.locale || "",
    stripeUrl: row.customer ? `${dashboard}/customers/${row.customer}` : undefined, // the guest's payments, to refund
    balance: await balanceLink(env, origin, row), // { url } while part of the price is still due
  });
  const byEvent = new Map();
  for (const row of rows) {
    if (!byEvent.has(row.event)) byEvent.set(row.event, []);
    byEvent.get(row.event).push(await entry(row));
  }
  const totals = (entries) => ({
    received: entries.reduce((sum, e) => sum + e.paid - e.refunded, 0),
    due: entries.reduce((sum, e) => sum + e.due, 0),
  });

  const events = content.events.map((event) => {
    const entries = byEvent.get(event.slug) ?? [];
    byEvent.delete(event.slug);
    const taken = entries.filter((e) => e.type === "book" && e.status === "paid").length;
    return {
      slug: event.slug,
      kind: event.kind,
      title: event.region.en,
      image: event.image ?? "",
      dates: event.dates.en,
      start: event.start,
      end: event.end,
      mode: event.mode,
      hidden: !!event.hidden,
      example: !!event.example,
      places: event.places,
      left: Math.max(0, event.places - taken),
      ...totals(entries),
      entries,
    };
  });

  const masterclassEntries = byEvent.get("masterclass") ?? [];
  byEvent.delete("masterclass");
  // Bookings for events no longer in events.json (removed from the admin page after they took place)
  const removed = [...byEvent].map(([slug, entries]) => ({ slug, title: slug, ...totals(entries), entries }));

  return json({
    updatedAt: new Date().toISOString(),
    currency: content.currency,
    events,
    masterclass: {
      title: "Four Clearings Masterclass",
      price: Number(shop.masterclass.price),
      ...totals(masterclassEntries),
      entries: masterclassEntries,
    },
    removed,
    sessions: await calSessions(env),
    links: linksOn(env),
  });
}

/** Individual sessions from Cal.com (API v2), in the same groups as Cal.com's own bookings screen. */
async function calSessions(env) {
  const empty = { upcoming: [], unconfirmed: [], past: [], cancelled: [] };
  if (!env.CAL_API_KEY) return { connected: false, ...empty };
  const list = async (status, query = "") => {
    const response = await fetch(`https://api.cal.com/v2/bookings?status=${status}&take=100${query}`, {
      headers: { authorization: `Bearer ${env.CAL_API_KEY}`, "cal-api-version": "2024-08-13" },
    });
    const result = await response.json();
    if (!response.ok || result.status !== "success" || !Array.isArray(result.data)) throw new Error(`${status}: ${response.status}`);
    return result.data.map(session);
  };
  try {
    const [upcoming, unconfirmed, past, cancelled] = await Promise.all([
      list("upcoming", "&sortStart=asc"),
      list("unconfirmed", "&sortStart=asc"),
      list("past", "&sortStart=desc"),
      list("cancelled", "&sortStart=desc"),
    ]);
    return { connected: true, upcoming, unconfirmed, past: past.slice(0, 30), cancelled: cancelled.slice(0, 30) };
  } catch (error) {
    console.error("cal.com bookings failed", error);
    return { connected: true, error: true, ...empty };
  }
}

const session = (booking) => {
  const attendees = (booking.attendees ?? []).map((a) => ({ name: a.name ?? "", email: a.email ?? "", timeZone: a.timeZone ?? "" }));
  const responses = booking.bookingFieldsResponses ?? {};
  const note = [booking.description, responses.notes].find((text) => typeof text === "string" && text.trim()) ?? "";
  const location = typeof booking.location === "string" ? booking.location : "";
  return {
    id: String(booking.id ?? booking.uid),
    uid: String(booking.uid ?? ""),
    title: booking.title ?? booking.eventType?.slug ?? "Session",
    start: booking.start,
    end: booking.end,
    duration: booking.duration ?? Math.round((new Date(booking.end) - new Date(booking.start)) / 60000),
    status: booking.status ?? "",
    attendees,
    note: note.trim(),
    cancellationReason: booking.cancellationReason ?? "",
    meetingUrl: booking.meetingUrl ?? (location.startsWith("http") ? location : ""),
    location: location.startsWith("http") ? "" : location.replace(/^integrations:/, ""),
  };
};

/** True when the request carries BOOKINGS_KEY. Both sides are hashed first, so the comparison takes the same time. */
async function hasKey(request, env) {
  const key = env.BOOKINGS_KEY;
  const sent = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!key || key.length < 32 || !sent) return false;
  const digest = async (value) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([digest(sent), digest(key)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
