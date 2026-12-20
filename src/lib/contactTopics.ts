import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import type { ContactTopics } from "@/lib/contact";
import { events, fill, t } from "@/lib/events";
import { products } from "@/lib/products";

/**
 * What the contact form can fill in: each offer picks its option in "What are you curious about?" (after "Not sure
 * yet", the options follow the order of `products`), and each retreat or workshop also writes its name and dates.
 */
export function contactTopics(dict: Dictionary, locale: Locale): ContactTopics {
  const interest = (product: (typeof products)[number]) => products.indexOf(product) + 1;
  return Object.fromEntries([
    ...products.map((product) => [product, { interest: interest(product) }]),
    ...events.map((event) => [
      event.slug,
      {
        interest: interest(event.kind === "workshop" ? "workshops" : "retreats"),
        message: `${fill(dict.contact.about, { what: `${t(event.region, locale)}, ${t(event.dates, locale)}` })}\n\n`,
      },
    ]),
  ]);
}
