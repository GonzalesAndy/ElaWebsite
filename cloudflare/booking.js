/**
 * Retreat and workshop bookings. Events, prices and places come from src/content/events.json (edited in /admin/),
 * so what a visitor pays is always worked out here, never taken from the page.
 *
 *   GET  /api/availability   → { "<event slug>": places left }
 *   POST /api/book           → type "book":     creates a Stripe Checkout Session for Embedded Checkout
 *                              type "apply":    records the application and emails Elena
 *                              type "waitlist": records the waiting-list entry and emails Elena
 *   POST /api/buy            → the masterclass (src/content/shop.json): a Stripe Checkout Session, like a booking
 *   POST /api/stripe-webhook → Stripe confirms a payment: the booking is recorded and Elena gets an email; or reports a
 *                              refund: once all the money is back, the booking is cancelled and its place is free again
 *                              (the endpoint needs the events checkout.session.completed and charge.refunded)
 *   POST /api/booking-confirm → the thank-you page asks the same about its session_id, in case the webhook is late
 *                              or missing (e.g. locally). Either way a payment is recorded and announced only once.
 *   GET  /api/balance?b=&t=  → the rest of a booking paid with a deposit: what is still due (personal link from the
 *   POST /api/balance          bookings page, signed with LINK_SECRET); POST opens a Stripe checkout for exactly that.
 *
 * Settings (wrangler.toml and `wrangler secret put`):
 *   DB                     D1 database with the bookings table (cloudflare/migrations)
 *   STRIPE_SECRET_KEY      secret: sk_test_… or sk_live_…
 *   STRIPE_PUBLISHABLE_KEY var:    pk_test_… or pk_live_…
 *   STRIPE_WEBHOOK_SECRET  secret: whsec_… from the webhook endpoint in the Stripe dashboard
 *   BOOKING_DEMO           var:    "true" shows a stand-in payment step and takes no money (preview only); also
 *                                  opens every event and the masterclass, where the live site books only what is
 *                                  open for booking in the admin
 *   LINK_SECRET            secret: signs the personal payment links for the rest of a booking (long and random;
 *                                  a new one makes links already sent stop working)
 */
import content from "../src/content/events.json";
import shop from "../src/content/shop.json";
import { sendToElena } from "./mail.js";


const STRIPE_VERSION = "2024-06-20";
/** Stripe's payment form in the site's colours, so it reads as part of the page (closest font Stripe offers). */
const BRANDING = { background_color: "#F8F7F3", button_color: "#4D5F3A", border_style: "rounded", font_family: "lato" };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const json = (data, status = 200) => Response.json(data, { status });
const events = content.events.filter((event) => !event.hidden);
const findEvent = (slug) => events.find((event) => event.slug === slug);
/**
 * On the live site only what is open for booking in the admin can be paid for: events marked "live" and the
 * masterclass once shop.json has masterclass.open. BOOKING_DEMO (preview and demo) opens everything.
 */
const bookable = (env, event) => env.BOOKING_DEMO === "true" || event.live === true;
/** Online payment as a whole (shop.json, payments.open). Off: nothing can be paid, the pages show how to reach Elena. */
const paymentsOpen = (env) => env.BOOKING_DEMO === "true" || shop.payments?.open === true;
const masterclassOpen = (env) => env.BOOKING_DEMO === "true" || shop.masterclass.open === true;

/** Places taken per event: paid bookings (and preview bookings in demo mode). */
async function placesTaken(env) {
  if (!env.DB) return {};
  const { results } = await env.DB.prepare(
    "SELECT event, COUNT(*) AS taken FROM bookings WHERE type = 'book' AND status = 'paid' GROUP BY event",
  ).all();
  return Object.fromEntries(results.map((row) => [row.event, row.taken]));
}

export async function availability(env) {
  const taken = await placesTaken(env).catch(() => ({}));
  const left = Object.fromEntries(events.map((event) => [event.slug, Math.max(0, event.places - (taken[event.slug] ?? 0))]));
  return new Response(JSON.stringify(left), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** The visitor's choices checked against the event; returns the chosen labels, the total price and the deposit. */
function price(event, choices) {
  let total = event.price;
  let deposit = event.deposit;
  const chosen = [];
  for (const option of event.options) {
    const choice = option.choices.find((c) => c.id === choices?.[option.id]) ?? option.choices[0];
    if (!choice) continue;
    total += choice.extra;
    deposit += choice.depositExtra ?? 0;
    chosen.push(`${option.label.en}: ${choice.label.en}${choice.extra ? ` (+€${choice.extra})` : ""}`);
  }
  return { total, chosen, deposit: Math.min(deposit, total) };
}

export async function book(request, env, url) {
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
  const input = await request.json().catch(() => null);
  if (!input) return json({ error: "bad request" }, 400);
  if (input.company) return json({ ok: true }); // honeypot

  const event = findEvent(String(input.event ?? ""));
  const field = (name, max) => String(input[name] ?? "").trim().slice(0, max);
  const name = field("name", 200).replace(/[\r\n]+/g, " ");
  const email = field("email", 200);
  const phone = field("phone", 50).replace(/[\r\n]+/g, " ");
  const notes = field("notes", 5000);
  const locale = field("locale", 5);
  const type = ["book", "apply", "waitlist"].includes(input.type) ? input.type : null;
  if (!event || !bookable(env, event) || !type || !name || !emailPattern.test(email) || /[\r\n]/.test(email)) {
    return json({ error: "invalid" }, 400);
  }
  if (type === "book" && (event.mode !== "book" || input.acceptTerms !== true)) return json({ error: "invalid" }, 400);

  if (type === "book" && !paymentsOpen(env)) return json({ error: "payments closed" }, 403);

  const { total, chosen, deposit } = price(event, input.choices);
  const payment = input.payment === "deposit" && event.deposit > 0 ? "deposit" : "full";
  const dueNow = payment === "deposit" ? deposit : total;
  const booking = { id: crypto.randomUUID(), event: event.slug, type, name, email, phone, notes, locale, chosen, payment, total, dueNow };

  if (type !== "book") {
    await save(env, { ...booking, status: type === "apply" ? "applied" : "waiting" });
    await notifyElena(env, eventTitle(event), booking, type === "apply" ? "New application" : "Waiting list");
    return json({ ok: true });
  }

  const taken = await placesTaken(env).catch(() => ({}));
  if (event.places - (taken[event.slug] ?? 0) <= 0) return json({ error: "full" }, 409);

  // Preview: no Stripe account yet. The second call ("Pay (preview)") records the booking as if paid.
  if (!env.STRIPE_SECRET_KEY) {
    if (env.BOOKING_DEMO !== "true") return json({ error: "payments not set up" }, 503);
    if (!input.demoConfirm) return json({ demo: true, amount: dueNow });
    await save(env, { ...booking, status: "paid", paid: dueNow, stripeSession: "preview" });
    await notifyElena(env, eventTitle(event), { ...booking, paid: dueNow }, "New booking (PREVIEW, no money taken)").catch(() => {});
    return json({ ok: true });
  }

  const session = await stripe(env, "checkout/sessions", {
    ui_mode: "embedded",
    branding_settings: BRANDING,
    mode: "payment",
    customer_email: email,
    locale: ["de", "sk", "it", "en"].includes(locale) ? locale : "auto",
    return_url: `${url.origin}/${locale || "en"}/book/thanks/?type=paid&event=${event.slug}&session_id={CHECKOUT_SESSION_ID}`,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: content.currency,
          unit_amount: Math.round(dueNow * 100),
          product_data: {
            name: `${event.region.en} · ${event.dates.en}${payment === "deposit" ? " · Deposit" : ""}`,
            description: chosen.join(" · ") || undefined,
          },
        },
      },
    ],
    // A deposit saves the card, so the balance can be charged later without asking for it again
    payment_intent_data: payment === "deposit" ? { setup_future_usage: "off_session" } : undefined,
    customer_creation: "always",
    metadata: { booking: booking.id, event: event.slug, name, choices: chosen.join("; ").slice(0, 450) },
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // an unpaid checkout lapses after an hour
  });
  if (!session.client_secret) {
    console.error("stripe session failed", session.error);
    return json({ error: "payment failed" }, 502);
  }
  await save(env, { ...booking, status: "pending", stripeSession: session.id });
  return json({ clientSecret: session.client_secret, publishableKey: env.STRIPE_PUBLISHABLE_KEY });
}

/** The masterclass: Stripe asks for the email and card in its own form, so nothing is needed from the page but the language. */
export async function buy(request, env, url) {
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
  const input = await request.json().catch(() => null);
  if (!input || input.product !== "masterclass") return json({ error: "invalid" }, 400);
  if (!masterclassOpen(env) || !paymentsOpen(env)) return json({ error: "not available" }, 404);
  const locale = ["en", "de", "sk", "it"].includes(input.locale) ? input.locale : "en";
  const price = Number(shop.masterclass.price);
  const purchase = {
    id: crypto.randomUUID(), event: "masterclass", type: "buy", name: "", email: "", phone: "", notes: "",
    locale, chosen: [], payment: "full", total: price,
  };

  if (!env.STRIPE_SECRET_KEY) {
    if (env.BOOKING_DEMO !== "true") return json({ error: "payments not set up" }, 503);
    if (!input.demoConfirm) return json({ demo: true, amount: price });
    await save(env, { ...purchase, status: "paid", paid: price, stripeSession: "preview" });
    return json({ ok: true });
  }

  const session = await stripe(env, "checkout/sessions", {
    ui_mode: "embedded",
    branding_settings: BRANDING,
    mode: "payment",
    locale,
    return_url: `${url.origin}/${locale}/book/thanks/?type=masterclass&session_id={CHECKOUT_SESSION_ID}`,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: content.currency,
          unit_amount: Math.round(price * 100),
          product_data: { name: MASTERCLASS, description: "4-week guided masterclass" },
        },
      },
    ],
    billing_address_collection: "auto",
    customer_creation: "always",
    metadata: { booking: purchase.id, event: "masterclass" },
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
  });
  if (!session.client_secret) {
    console.error("stripe session failed", session.error);
    return json({ error: "payment failed" }, 502);
  }
  await save(env, { ...purchase, status: "pending", stripeSession: session.id });
  return json({ clientSecret: session.client_secret, publishableKey: env.STRIPE_PUBLISHABLE_KEY });
}

export async function stripeWebhook(request, env) {
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
  const body = await request.text();
  if (!(await verifyStripe(body, request.headers.get("stripe-signature"), env.STRIPE_WEBHOOK_SECRET))) {
    return json({ error: "bad signature" }, 400);
  }
  const message = JSON.parse(body);
  if (message.type === "checkout.session.completed") await recordPayment(env, message.data.object);
  if (message.type === "charge.refunded") await recordRefund(env, message.data.object.id);
  return json({ ok: true });
}

export async function confirmBooking(request, env) {
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);
  const { sessionId } = await request.json().catch(() => ({}));
  if (!env.STRIPE_SECRET_KEY || typeof sessionId !== "string" || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return json({ error: "invalid" }, 400);
  }
  const session = await stripe(env, `checkout/sessions/${sessionId}`);
  if (session.error) return json({ error: "not found" }, 404);
  await recordPayment(env, session);
  return json({ paid: session.payment_status === "paid" });
}

/**
 * Marks the booking paid and emails Elena, once: a second call for the same session changes nothing. Only a pending
 * booking can become paid, so opening the thank-you page again doesn't bring a cancelled booking back.
 */
async function recordPayment(env, session) {
  if (session.payment_status !== "paid") return;
  if (session.metadata?.kind === "balance") return recordBalance(env, session.id, session.metadata.booking, session.amount_total / 100);
  const paid = session.amount_total / 100;
  const meta = session.metadata ?? {};
  let booking = { type: meta.event === "masterclass" ? "buy" : "book", name: meta.name || session.customer_details?.name, email: session.customer_details?.email, chosen: meta.choices ? meta.choices.split("; ") : [] };
  if (env.DB) {
    const { meta: result } = await env.DB.prepare(
      `UPDATE bookings SET status = 'paid', paid = ?, customer = ?,
         name = COALESCE(NULLIF(name, ''), ?), email = COALESCE(NULLIF(email, ''), ?)
       WHERE stripe_session = ? AND status = 'pending'`,
    )
      .bind(paid, session.customer ?? null, session.customer_details?.name ?? "", session.customer_details?.email ?? "", session.id)
      .run();
    if (!result.changes) return; // already recorded
    const row = await env.DB.prepare("SELECT * FROM bookings WHERE stripe_session = ?").bind(session.id).first();
    if (row) booking = { ...row, chosen: row.choices ? row.choices.split("; ") : [] };
  }
  const event = findEvent(meta.event);
  const title = meta.event === "masterclass" ? MASTERCLASS : event ? eventTitle(event) : null;
  const heading = meta.event === "masterclass" ? "New masterclass participant" : "New booking";
  if (title) await notifyElena(env, title, { ...booking, paid }, heading).catch((e) => console.error(e));
}

/**
 * A refund made in the Stripe dashboard. Stripe is asked for the payment's current state, so repeated or late
 * messages can't change the result. A partial refund is only noted; when everything the guest paid (deposit and rest)
 * is back, the booking is cancelled: the place is free again and the payment link stops working. Emails Elena.
 */
async function recordRefund(env, chargeId) {
  if (!env.DB || !env.STRIPE_SECRET_KEY) return;
  const charge = await stripe(env, `charges/${chargeId}`);
  if (charge.error) throw new Error(`refund: ${charge.error.message}`); // Stripe sends the message again later
  if (!charge.payment_intent) return;
  const found = await stripe(env, `checkout/sessions?payment_intent=${charge.payment_intent}&limit=1`);
  if (found.error) throw new Error(`refund: ${found.error.message}`);
  const session = found.data[0];
  const id = session?.metadata?.booking;
  if (!id || !(await bookingRow(env, id))) return; // not a booking on this site

  await recordPayment(env, session); // in case the payment itself was never reported
  const before = await bookingRow(env, id);
  const now = new Date().toISOString();
  const [saved] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO refunds (payment_intent, booking, amount, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (payment_intent) DO UPDATE SET amount = excluded.amount, updated_at = excluded.updated_at
       WHERE amount != excluded.amount`,
    ).bind(charge.payment_intent, id, charge.amount_refunded / 100, now),
    env.DB.prepare(
      "UPDATE bookings SET refunded = (SELECT COALESCE(SUM(amount), 0) FROM refunds WHERE booking = bookings.id) WHERE id = ?",
    ).bind(id),
    env.DB.prepare(
      "UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'paid' AND refunded >= paid - 0.005",
    ).bind(now, id),
  ]);
  if (!saved.meta.changes) return; // already recorded
  const row = await bookingRow(env, id);
  const event = anyEvent(row.event);
  const title = row.event === "masterclass" ? MASTERCLASS : event ? eventTitle(event) : row.event;
  const heading = row.status === "cancelled" && before.status !== "cancelled" ? "Booking cancelled" : "Refund sent";
  await notifyElena(env, title, { ...row, chosen: row.choices ? row.choices.split("; ") : [] }, heading).catch((e) => console.error(e));
}

const bookingRow = (env, id) => env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(id).first();

async function save(env, b) {
  if (!env.DB) return;
  await env.DB.prepare(
    `INSERT INTO bookings (id, created_at, event, type, status, name, email, phone, notes, choices, payment, total, paid, locale, stripe_session)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(b.id, new Date().toISOString(), b.event, b.type, b.status, b.name, b.email, b.phone, b.notes,
      b.chosen.join("; "), b.payment, b.total, b.paid ?? 0, b.locale, b.stripeSession ?? null)
    .run();
}

const eventTitle = (event) => `${event.region.en}, ${event.dates.en}`;
const MASTERCLASS = "Four Clearings Masterclass";

function notifyElena(env, title, b, heading) {
  const lines = [
    `${heading}: ${title}`,
    "",
    `Name: ${b.name}`,
    `Email: ${b.email}`,
    b.phone ? `Phone: ${b.phone}` : null,
    ...(b.chosen ?? []),
    b.type === "book" ? `Payment: ${b.payment === "deposit" ? "deposit" : "full amount"}, paid €${b.paid} of €${b.total}` : null,
    b.type === "apply" ? `Total if booked: €${b.total}` : null,
    b.type === "buy" ? `Paid: €${b.paid}` : null,
    b.refunded > 0 ? `Refunded: €${b.refunded}` : null,
    b.status === "cancelled" && b.type === "book" ? "The place is free again on the website." : null,
    b.notes ? `\nNotes:\n${b.notes}` : null,
    "",
    `Site language: ${String(b.locale ?? "").toUpperCase()}`,
    "Reply to this email to answer directly.",
  ].filter((line) => line !== null);
  return sendToElena(env, {
    // Stripe test keys: no real money moved, so say so where Elena sees it first
    subject: `Aurea: ${env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? "TEST · " : ""}${heading} · ${title.split(",")[0]} · ${b.name || b.email}`,
    text: lines.join("\n"),
    replyName: b.name,
    replyEmail: b.email,
  });
}

/** Calls the Stripe API with form-encoded parameters (nested objects as key[sub]=value). */
async function stripe(env, path, params) {
  const headers = { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "stripe-version": STRIPE_VERSION };
  if (!params) return (await fetch(`https://api.stripe.com/v1/${path}`, { headers })).json();
  const form = new URLSearchParams();
  const add = (prefix, value) => {
    if (value === undefined || value === null) return;
    if (typeof value === "object") {
      for (const [key, inner] of Object.entries(value)) add(prefix ? `${prefix}[${key}]` : key, inner);
    } else form.append(prefix, String(value));
  };
  add("", params);
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/x-www-form-urlencoded" },
    body: form,
  });
  return response.json();
}

/** Checks Stripe's webhook signature (HMAC-SHA256 of "timestamp.body", at most five minutes old). */
async function verifyStripe(body, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((part) => part.split("=")));
  const signatures = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const timestamp = Number(parts.t);
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${body}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return signatures.some((signature) => signature.length === expected.length && timingSafeEqual(signature, expected));
}

function timingSafeEqual(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ---------- The rest of a booking (after a deposit) ---------- */

const locales = ["en", "de", "sk", "it"];
const encoder = new TextEncoder();
const base64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** The signature in a booking's payment link; a link can't be made for a booking without knowing LINK_SECRET. */
async function linkToken(env, bookingId) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.LINK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`balance:${bookingId}`));
  return base64url(new Uint8Array(mac)).slice(0, 32);
}

const dueOf = (row) => Math.max(0, Math.round(((row.total ?? 0) - (row.paid ?? 0)) * 100) / 100);
const anyEvent = (slug) => content.events.find((event) => event.slug === slug);

/** Whether Elena can send payment links at all. */
export const linksOn = (env) => !!env.LINK_SECRET && paymentsOpen(env);

/** For the bookings page: the personal link for the rest of a booking. Undefined when nothing is due or links are off. */
export async function balanceLink(env, origin, row) {
  const due = row.type === "book" && row.status === "paid" ? dueOf(row) : 0;
  if (!due || !paymentsOpen(env) || !env.LINK_SECRET || env.LINK_SECRET.length < 32) return undefined;
  const locale = locales.includes(row.locale) ? row.locale : "en";
  return { url: `${origin}/${locale}/book/balance/?b=${encodeURIComponent(row.id)}&t=${await linkToken(env, row.id)}` };
}

/** The booking behind a payment link, or null when the link is wrong or the booking isn't one with a deposit. */
async function linkedBooking(env, bookingId, token) {
  if (!env.DB || !env.LINK_SECRET || env.LINK_SECRET.length < 32 || typeof bookingId !== "string" || typeof token !== "string") return null;
  const expected = await linkToken(env, bookingId);
  if (token.length !== expected.length || !timingSafeEqual(token, expected)) return null;
  const row = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(bookingId).first();
  return row && row.type === "book" && row.status === "paid" ? row : null;
}

export async function balance(request, env, url) {
  const input = request.method === "POST" ? await request.json().catch(() => null) : Object.fromEntries(url.searchParams);
  if (!input || !["GET", "POST"].includes(request.method)) return json({ error: "invalid" }, 400);
  const row = await linkedBooking(env, input.b, input.t);
  if (!row) return json({ error: "invalid link" }, 404);

  const event = anyEvent(row.event);
  const due = dueOf(row);
  const info = {
    event: row.event,
    region: event?.region ?? { en: row.event },
    dates: event?.dates ?? { en: "" },
    image: event?.image ?? "",
    name: row.name,
    total: row.total,
    paid: row.paid,
    due,
  };
  if (request.method === "GET" || due <= 0) return json(info);
  if (!paymentsOpen(env)) return json({ error: "payments closed" }, 403);

  const locale = locales.includes(input.locale) ? input.locale : locales.includes(row.locale) ? row.locale : "en";
  if (!env.STRIPE_SECRET_KEY) {
    if (env.BOOKING_DEMO !== "true") return json({ error: "payments not set up" }, 503);
    if (!input.demoConfirm) return json({ ...info, demo: true });
    await recordBalance(env, `preview-${crypto.randomUUID()}`, row.id, due);
    return json({ ok: true });
  }

  const session = await stripe(env, "checkout/sessions", {
    ui_mode: "embedded",
    branding_settings: BRANDING,
    mode: "payment",
    // The same Stripe customer as the deposit, so both payments sit together in the dashboard
    customer: row.customer || undefined,
    customer_email: row.customer ? undefined : row.email,
    locale,
    return_url: `${url.origin}/${locale}/book/thanks/?type=balance&event=${row.event}&session_id={CHECKOUT_SESSION_ID}`,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: content.currency,
          unit_amount: Math.round(due * 100),
          product_data: { name: `${event?.region.en ?? row.event} · ${event?.dates.en ?? ""} · Balance` },
        },
      },
    ],
    metadata: { booking: row.id, event: row.event, kind: "balance" },
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
  });
  if (!session.client_secret) {
    console.error("stripe balance session failed", session.error);
    return json({ error: "payment failed" }, 502);
  }
  return json({ ...info, clientSecret: session.client_secret, publishableKey: env.STRIPE_PUBLISHABLE_KEY });
}

/** Adds a later payment to its booking and emails Elena, once per Stripe session. */
async function recordBalance(env, sessionId, bookingId, amount) {
  if (!env.DB || !bookingId || !(amount > 0) || !(await bookingRow(env, bookingId))) return;
  const { meta } = await env.DB.prepare(
    "INSERT OR IGNORE INTO payments (stripe_session, booking, amount, kind, created_at) VALUES (?, ?, ?, 'balance', ?)",
  )
    .bind(sessionId, bookingId, amount, new Date().toISOString())
    .run();
  if (!meta.changes) return; // already recorded
  await env.DB.prepare("UPDATE bookings SET paid = paid + ? WHERE id = ?").bind(amount, bookingId).run();
  const row = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(bookingId).first();
  const event = row && anyEvent(row.event);
  if (!row || !event) return;
  const booking = { ...row, chosen: row.choices ? row.choices.split("; ") : [] };
  // Possible when the guest still had the payment page open while the booking was being cancelled
  const heading = row.status === "cancelled" ? "Payment for a cancelled booking, please refund it" : "Balance paid";
  await notifyElena(env, eventTitle(event), booking, heading).catch((e) => console.error(e));
}
