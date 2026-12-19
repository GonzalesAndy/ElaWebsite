/**
 * Runs only for the paths in run_worker_first (wrangler.toml); every other request is a static file.
 *   /             → redirect to the visitor's language (a real redirect, so search engines see it too)
 *   /api/contact  → the contact form: emails the message to Elena through Cloudflare Email Routing
 *   /api/availability, /api/book, /api/buy, /api/booking-confirm, /api/stripe-webhook → retreat and workshop bookings (booking.js)
 *   /api/balance  → the rest of a booking after a deposit, from the personal link Elena sends (booking.js)
 *   /api/bookings → Elena's private bookings page, behind Cloudflare Access (bookings-overview.js)
 */
import { availability, balance, book, buy, confirmBooking, stripeWebhook } from "./booking.js";
import { bookingsOverview } from "./bookings-overview.js";
import { sendToElena } from "./mail.js";

const LOCALES = ["en", "de", "sk", "it"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return languageRedirect(request, url);
    if (url.pathname === "/api/contact") return contact(request, env);
    if (url.pathname === "/api/availability") return availability(env);
    if (url.pathname === "/api/book") return book(request, env, url);
    if (url.pathname === "/api/buy") return buy(request, env, url);
    if (url.pathname === "/api/stripe-webhook") return stripeWebhook(request, env);
    if (url.pathname === "/api/booking-confirm") return confirmBooking(request, env);
    if (url.pathname === "/api/bookings") return bookingsOverview(request, env);
    if (url.pathname === "/api/balance") return balance(request, env, url);
    return env.ASSETS.fetch(request);
  },
};

function languageRedirect(request, url) {
  const wanted = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((part) => part.trim().slice(0, 2).toLowerCase());
  const locale = wanted.find((l) => LOCALES.includes(l)) ?? "en";
  return new Response(null, {
    status: 302,
    headers: { location: `/${locale}/${url.search}`, vary: "accept-language" },
  });
}

async function contact(request, env) {
  const json = (data, status = 200) => Response.json(data, { status });
  if (request.method !== "POST") return json({ error: "method not allowed" }, 405);

  const data = await request.formData().catch(() => null);
  if (!data) return json({ error: "bad request" }, 400);
  if (data.get("company")) return json({ ok: true }); // honeypot: bots fill the hidden field

  const field = (name, max) => String(data.get(name) ?? "").trim().slice(0, max);
  const name = field("name", 200).replace(/[\r\n]+/g, " ");
  const email = field("email", 200);
  const interest = field("interest", 200).replace(/[\r\n]+/g, " ");
  const message = field("message", 10000);
  const locale = field("locale", 5);
  if (!name || !emailPattern.test(email) || /[\r\n]/.test(email) || message.length < 2) {
    return json({ error: "invalid" }, 400);
  }

  const text = [
    message,
    "",
    "-----",
    `Name: ${name}`,
    `Email: ${email}`,
    `Interest: ${interest}`,
    `Site language: ${locale.toUpperCase()}`,
    "",
    "Reply to this email to answer directly.",
  ].join("\n");

  try {
    await sendToElena(env, { subject: `Aurea: ${name} · ${interest}`, text, replyName: name, replyEmail: email });
    return json({ ok: true });
  } catch (error) {
    console.error("contact form send failed", error);
    return json({ error: "send failed" }, 502);
  }
}
