/** Mail to Elena through Cloudflare Email Routing (the MAIL binding in wrangler.toml). */
import { EmailMessage } from "cloudflare:email";

const FROM = "website@elarepka.com";

/** Emails Elena (CONTACT_TO, a verified Email Routing address). Replying answers the visitor directly. */
export async function sendToElena(env, { subject, text, replyName, replyEmail }) {
  const raw = [
    `From: "Aurea website" <${FROM}>`,
    `To: ${env.CONTACT_TO}`,
    `Reply-To: ${displayName(replyName)} <${replyEmail}>`,
    `Subject: ${encodeWord(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@elarepka.com>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64(text).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");

  await env.MAIL.send(new EmailMessage(FROM, env.CONTACT_TO, raw));
}

function base64(text) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

const ascii = (text) => /^[\x20-\x7e]*$/.test(text);

/** RFC 2047 header encoding, so subjects and names with accents survive. */
function encodeWord(text) {
  return ascii(text) ? text : `=?UTF-8?B?${base64(text)}?=`;
}

function displayName(text) {
  return ascii(text) ? `"${text.replace(/["\\]/g, "")}"` : encodeWord(text);
}
